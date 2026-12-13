import {DEFAULT_RADIO_SETTINGS,radioMix,tuningMix,sanitizeSettings,type RadioSettings,type RadioMix} from './radioMix';
interface Clip {buffer:AudioBuffer;url:string;}
interface Voice {source:AudioBufferSourceNode;gain:GainNode;started:number;offset:number;}
export interface RadioStatus {state:'locked'|'ready'|'suspended'|'unavailable';loaded:number[];missing:number[];errors:string[];station:number;interferenceReady:boolean;noiseLevelDb:number|null;}
type Host={createContext:()=>AudioContext;fetch:typeof fetch;timer:typeof setTimeout;clear:typeof clearTimeout};
const browserHost:Host={createContext:()=>new AudioContext(),fetch:(...args)=>fetch(...args),timer:(...args)=>setTimeout(...args),clear:id=>clearTimeout(id)};
/** Dedicated ambient bus. Never touches Phaser, ShutterSound or their destinations. */
export class TunnelRadio {
  settings={...DEFAULT_RADIO_SETTINGS};
  private context:AudioContext|null=null;
  private master:GainNode|null=null;
  private music:GainNode|null=null;
  private lowpass:BiquadFilterNode|null=null;
  private noiseGain:GainNode|null=null;
  private noiseMonitor:AnalyserNode|null=null;
  private noiseSamples=new Float32Array(256);
  private voices=new Map<number,Voice>();
  private noise:Voice|null=null;
  private buffers=new Map<number,Clip>();
  private offsets=new Map<number,number>();
  private urls:(string|null)[];
  private noiseUrl:string|null;
  private pending:AbortController|null=null;
  private loadingKey:number|null=null;
  private failures=new Set<number>();
  private errors:string[]=[];
  private z:number;
  private nearest=0;
  private tuned:number|null=null;
  private opening=false;
  private openingClockStarted=false;
  private tuning:{from:number;to:number;started:number;duration:number;targetZ:number|null}|null=null;
  private tuningTimer:ReturnType<typeof setTimeout>|null=null;
  private allowed=false;
  private hidden=false;
  private unlocked=false;
  private disposed=false;
  private generation=0;
  private suspendTimer:ReturnType<typeof setTimeout>|null=null;
  private retirement=new Set<AudioBufferSourceNode>();
  private lastPosition=NaN;
  constructor(private starts:readonly number[],urls:(string|null)[],noiseUrl:string|null,private trims:readonly number[],private notify:(status:RadioStatus)=>void=()=>{},private host:Host=browserHost,private diagnostics=false){
    this.urls=[...urls];this.noiseUrl=noiseUrl;this.z=starts[0];
  }
  status():RadioStatus{return {state:!this.urls.some(Boolean)?'unavailable':this.context?.state==='running'?'ready':this.unlocked?'suspended':'locked',loaded:[...this.buffers.keys()].filter(i=>i>=0),missing:this.urls.flatMap((url,i)=>url?[]:[i]),errors:[...this.errors],station:this.nearest,interferenceReady:this.buffers.has(-1),noiseLevelDb:this.readNoiseLevel()};}
  private readNoiseLevel(){
    if(!this.noiseMonitor||!this.noise||this.context?.state!=='running')return null;
    this.noiseMonitor.getFloatTimeDomainData(this.noiseSamples);
    let peak=0;for(const sample of this.noiseSamples)peak=Math.max(peak,Math.abs(sample));
    return peak>0?Math.round(20*Math.log10(peak)):null;
  }
  private emit(){if(!this.disposed)this.notify(this.status());}
  private automate(param:AudioParam,value:number,tau=this.settings.smoothing){
    if(!this.context)return;const now=this.context.currentTime;
    if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);else param.cancelScheduledValues(now);
    param.setTargetAtTime(value,now,tau);
  }
  async unlock(){
    if(this.disposed)return;
    if(!this.urls.some(Boolean)){this.emit();return;}
    // Called only from a trusted pointer/key gesture by the bridge or its test button.
    try{
      if(!this.context){
        const ctx=this.host.createContext();this.context=ctx;
        this.master=ctx.createGain();this.master.gain.value=0;this.master.connect(ctx.destination);
        this.music=ctx.createGain();this.music.gain.value=this.settings.musicVolume;
        this.lowpass=ctx.createBiquadFilter();this.lowpass.type='lowpass';this.lowpass.frequency.value=18000;this.lowpass.Q.value=.35;
        this.music.connect(this.lowpass);this.lowpass.connect(this.master);
        this.noiseGain=ctx.createGain();this.noiseGain.gain.value=0;
        if(this.diagnostics){this.noiseMonitor=ctx.createAnalyser();this.noiseMonitor.fftSize=256;this.noiseGain.connect(this.noiseMonitor);this.noiseMonitor.connect(this.master);}
        else this.noiseGain.connect(this.master);
      }
      await this.context.resume();if(this.disposed)return;
      this.unlocked=this.context.state==='running';this.sync();this.emit();
    }catch{this.errors=['No se pudo habilitar el audio. Volvé a pulsar Activar radio.'];this.emit();}
  }
  setAsset(index:number,url:string|null){
    if(index<0)this.noiseUrl=url;else this.urls[index]=url;
    if(this.loadingKey===index)this.pending?.abort();
    this.buffers.delete(index);this.failures.delete(index);this.offsets.delete(index);
    if(index<0)this.stopNoise();else this.stopVoice(index);
    this.lastPosition=NaN;this.sync();this.emit();
  }
  configure(value:RadioSettings){this.settings=sanitizeSettings(value);this.lastPosition=NaN;this.sync();}
  setState(allowed:boolean,hidden=false){
    this.allowed=allowed;this.hidden=hidden;this.lastPosition=NaN;this.sync();
  }
  position(z:number){
    if(!Number.isFinite(z))return;
    if(Math.abs(z-this.lastPosition)<.002&&radioMix(z,this.starts,this.settings).nearest===this.nearest)return;
    this.z=z;this.lastPosition=z;this.sync();
  }
  shutter(open:boolean){
    this.opening=open;this.openingClockStarted=false;this.tuning=null;this.clearTuningTimer();
    if(open){this.tuned=0;this.z=this.starts[0];this.nearest=0;}
    if(this.context)this.stopAll(true);
  }
  navigate(index:number,targetZ:number){
    if(!Number.isInteger(index)||index<0||index>=this.starts.length||!Number.isFinite(targetZ))return;
    this.opening=false;this.openingClockStarted=false;
    this.beginTune(index,targetZ);this.sync();
  }
  scroll(){if(this.tuning&&!this.opening)this.tuning.targetZ=null;}
  private beginTune(to:number,targetZ:number|null){
    if(this.tuning?.to===to){this.tuning.targetZ=targetZ;return;}
    if(!this.tuning&&this.tuned===to)return;
    this.stopNoise();
    const from=this.voices.size?[...this.voices.keys()][0]:this.tuned===null?this.nearest:-1;
    this.tuning={from,to,started:this.context?.currentTime??0,duration:this.settings.tuningSeconds,targetZ};
  }
  private wanted(){
    const candidate=this.tuning?.to??radioMix(this.z,this.starts,this.settings).nearest;
    const order=[candidate,...this.voices.keys(),candidate-1,candidate+1];
    return [...new Set(order)].filter(i=>i>=0&&i<this.urls.length).slice(0,3);
  }
  private clearTuningTimer(){if(this.tuningTimer!==null){this.host.clear(this.tuningTimer);this.tuningTimer=null;}}
  private currentMix():RadioMix{
    let candidate=this.opening?0:radioMix(this.z,this.starts,this.settings).nearest;
    const previous=this.tuning?.to??this.tuned;
    // Small spatial hysteresis avoids repeated retuning from tiny scroll reversals.
    if(previous!==null&&Math.abs(candidate-previous)===1){
      const boundary=this.starts[Math.max(candidate,previous)]+this.settings.transitionWidth/2;
      if(Math.abs(this.z-boundary)<.25)candidate=previous;
    }
    if(!this.context||!this.unlocked){
      this.tuned=candidate;
      return {tracks:this.opening?[]:[{index:candidate,gain:1}],noise:this.opening?1:0,weakness:0,cutoff:18000,nearest:candidate};
    }
    if(this.opening&&!this.tuning){
      this.tuned=0;
      this.tuning={from:-1,to:0,started:this.context.currentTime,duration:2,targetZ:null};
      this.openingClockStarted=false;
    }
    if(this.tuned===null)this.tuned=candidate;
    if(!this.opening&&(this.tuning?.targetZ===null||!this.tuning)){
      if(candidate!==(this.tuning?.to??this.tuned)&&this.allowed&&this.unlocked)this.beginTune(candidate,null);
    }
    this.clearTuningTimer();
    const tune=this.tuning;
    if(tune){
      if(this.opening&&!this.openingClockStarted){
        // Start the two-second introduction when the real dial loop is ready.
        tune.started=this.context.currentTime;
        if(this.buffers.has(-1)||!this.noiseUrl||this.failures.has(-1))this.openingClockStarted=true;
      }
      let progress=Math.max(0,((this.context?.currentTime??0)-tune.started)/tune.duration);
      if(tune.targetZ!==null&&Math.abs(this.z-tune.targetZ)>.08)progress=Math.min(progress,.6);
      if(!this.buffers.has(tune.to)&&!this.failures.has(tune.to))progress=Math.min(progress,.6);
      if(progress>=1){this.tuned=tune.to;this.tuning=null;this.opening=false;}
      else{
        if(this.allowed&&!this.hidden&&this.unlocked)this.tuningTimer=this.host.timer(()=>{this.tuningTimer=null;this.sync();},50);
        return tuningMix(tune.from,tune.to,progress,{...this.settings,interference:this.settings.interference&&this.buffers.has(-1)});
      }
    }
    return {tracks:[{index:this.tuned,gain:1}],noise:0,weakness:0,cutoff:18000,nearest:this.tuned};
  }
  private sync(){
    if(this.disposed)return;
    const mix=this.currentMix();
    if(mix.nearest!==this.nearest){this.nearest=mix.nearest;this.emit();}
    if(!this.context)return;
    if(this.suspendTimer!==null){this.host.clear(this.suspendTimer);this.suspendTimer=null;}
    if(!this.allowed||this.hidden||!this.unlocked){
      this.clearTuningTimer();this.tuning=null;this.tuned=radioMix(this.z,this.starts,this.settings).nearest;
      if(this.hidden){this.stopAll(true);void this.context.suspend().then(()=>this.emit()).catch(()=>{});}
      else{
        this.automate(this.master!.gain,0,.07);
        this.suspendTimer=this.host.timer(()=>{this.suspendTimer=null;if(this.disposed||this.allowed&&!this.hidden)return;this.stopAll(true);void this.context?.suspend().then(()=>this.emit()).catch(()=>{});},420);
      }
      this.pending?.abort();return;
    }
    // Resume an already-unlocked context; a denied resume remains silent until another gesture.
    if(this.context.state!=='running'){void this.context.resume().then(()=>{if(!this.disposed&&this.context?.state==='running')this.sync();}).catch(()=>{});return;}
    this.automate(this.master!.gain,1,.12);
    this.automate(this.music!.gain,this.settings.musicVolume);
    this.automate(this.lowpass!.frequency,mix.cutoff);
    const audible=mix.tracks.filter(t=>t.gain>.0001&&this.buffers.has(t.index)&&this.urls[t.index]);
    const wanted=new Set(audible.map(t=>t.index));
    for(const index of this.voices.keys())if(!wanted.has(index))this.stopVoice(index);
    for(const track of audible){const voice=this.voices.get(track.index)??this.startVoice(track.index);if(voice)this.automate(voice.gain.gain,track.gain*10**((this.trims[track.index]??0)/20));}
    // Never play static alone if the production music is missing or failed.
    const hasMusic=this.tuning?this.buffers.has(this.tuning.to)||this.tuning.from>=0&&this.buffers.has(this.tuning.from):audible.length>0;
    const noise=mix.noise&&hasMusic&&this.settings.interferenceVolume>0?mix.noise*this.settings.interferenceVolume:0;
    if(noise&&this.buffers.has(-1)&&!this.noise)this.noise=this.createVoice(-1,this.noiseGain!);
    this.automate(this.noiseGain!.gain,noise,noise>0?.045:.09);
    if(!noise)this.stopNoise();
    const keep=new Set(this.wanted());
    for(const index of this.buffers.keys())if(index>=0&&!keep.has(index)&&!this.voices.has(index))this.buffers.delete(index);
    if(this.pending&&this.loadingKey!==null&&this.loadingKey>=0&&!keep.has(this.loadingKey))this.pending.abort();
    this.loadNext();
    if(this.diagnostics)this.emit();
  }
  private loadNext(){
    if(this.pending||!this.allowed||this.hidden||!this.context||!this.unlocked||this.disposed)return;
    const wanted=this.wanted();
    const keys=[wanted[0],...(this.settings.interference?[-1]:[]),...wanted.slice(1)];
    const index=keys.find(i=>!this.buffers.has(i)&&!this.failures.has(i)&&(i<0?this.noiseUrl:this.urls[i]));
    if(index===undefined)return;
    const url=(index<0?this.noiseUrl:this.urls[index])!;
    const abort=new AbortController(),epoch=this.generation;
    this.pending=abort;this.loadingKey=index;
    void this.host.fetch(url,{signal:abort.signal}).then(response=>{if(!response.ok)throw Error('HTTP '+response.status);return response.arrayBuffer();})
      .then(bytes=>{if(abort.signal.aborted||this.disposed)throw Error('cancelled');if(bytes.byteLength>8*1024*1024)throw Error('Máximo 8 MB por pista.');return this.context!.decodeAudioData(bytes);})
      .then(buffer=>{if(abort.signal.aborted||this.disposed||epoch!==this.generation)return;
        if(buffer.duration<1||buffer.duration>60||buffer.numberOfChannels>2)throw Error('Usá mono/estéreo: música e interferencia de 1–60 s.');
        this.buffers.set(index,{buffer,url});
      }).catch(error=>{if(abort.signal.aborted||this.disposed)return;this.failures.add(index);this.errors=[...this.errors.slice(-5),`${index<0?'Interferencia':'Pista '+(index+1)}: ${error instanceof Error?error.message:'no disponible'}`];})
      .finally(()=>{if(this.pending!==abort)return;this.pending=null;this.loadingKey=null;if(!this.disposed){this.sync();this.emit();}});
  }
  private createVoice(index:number,destination:AudioNode):Voice|null{
    const ctx=this.context,clip=this.buffers.get(index);if(!ctx||!clip)return null;
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=clip.buffer;source.loop=true;gain.gain.value=index<0?1:0;
    source.connect(gain);gain.connect(destination);const offset=index<0?0:(this.offsets.get(index)??0)%clip.buffer.duration;
    source.start(0,offset);return {source,gain,started:ctx.currentTime,offset};
  }
  private startVoice(index:number){
    // Disconnect stopped music tails before the next decade becomes audible.
    for(const source of [...this.retirement]){try{source.stop();}catch{/* ended */}source.disconnect();this.retirement.delete(source);}
    const voice=this.createVoice(index,this.music!);if(voice)this.voices.set(index,voice);return voice;}
  private retire(index:number,voice:Voice){
    const ctx=this.context!;if(index>=0)this.offsets.set(index,voice.offset+ctx.currentTime-voice.started);
    voice.gain.gain.cancelScheduledValues(ctx.currentTime);voice.gain.gain.setTargetAtTime(0,ctx.currentTime,.012);
    // Bound rapid scrubbing tails as well as the two steady music voices.
    if(this.retirement.size>=2){const oldest=this.retirement.values().next().value!;try{oldest.stop();}catch{/* ended */}oldest.disconnect();this.retirement.delete(oldest);}
    this.retirement.add(voice.source);voice.source.onended=()=>{voice.source.disconnect();voice.gain.disconnect();this.retirement.delete(voice.source);};
    voice.source.stop(ctx.currentTime+.06);
  }
  private stopVoice(index:number){const voice=this.voices.get(index);if(voice){this.retire(index,voice);this.voices.delete(index);}}
  private stopNoise(){if(this.noise){this.retire(-1,this.noise);this.noise=null;}}
  private stopAll(immediate=false){
    for(const index of this.voices.keys())this.stopVoice(index);this.stopNoise();
    if(immediate)for(const source of [...this.retirement]){try{source.stop();}catch{/* ended */}source.disconnect();this.retirement.delete(source);}
    if(this.master){this.master.gain.cancelScheduledValues(this.context!.currentTime);this.master.gain.value=0;}
  }
  dispose(){
    this.disposed=true;this.clearTuningTimer();this.generation++;this.pending?.abort();if(this.suspendTimer!==null)this.host.clear(this.suspendTimer);
    this.stopAll(true);for(const source of this.retirement){try{source.stop();}catch{/* already stopped */}source.disconnect();}
    this.retirement.clear();this.buffers.clear();this.offsets.clear();void this.context?.close().catch(()=>{});
  }
}
