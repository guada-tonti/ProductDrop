import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
const compile=async(path,replacements=[])=>{let code=ts.transpile(await fs.readFile(path,'utf8'),{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020});for(const [a,b]of replacements)code=code.replace(a,b);return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');};
const mixUrl=await compile('src/audio/tunnel/radioMix.ts');
const {radioMix,tuningMix,DEFAULT_RADIO_SETTINGS:s,sanitizeSettings}=await import(mixUrl);
const starts=[-4.5,-40.5,-76.5,-112.5,-148.5,-184.5];
for(let i=0;i<6;i++){const m=radioMix(starts[i]-10,starts,s);assert.deepEqual(m.tracks,[{index:i,gain:1}]);assert.equal(m.noise,0);}
for(let i=1;i<6;i++){
 const anchor=radioMix(starts[i],starts,s);assert.deepEqual(anchor.tracks,[{index:i,gain:1}]);assert.equal(anchor.noise,0,'header anchor must be fully tuned');
 const mid=radioMix(starts[i]+s.transitionWidth/2,starts,s);assert.equal(mid.noise,1);assert.equal(mid.tracks.length,0);
 for(let p=0;p<=1;p+=.005){const m=tuningMix(i-1,i,p,s);assert.ok(m.tracks.length<=1,'never overlap decades');if(p>.25&&p<.65){assert.equal(m.tracks.length,0);assert.equal(m.noise,1);}}
 assert.equal(tuningMix(i-1,i,.5,{...s,interference:false}).noise,0);
}
assert.equal(sanitizeSettings({...s,transitionWidth:NaN,musicVolume:999}).transitionWidth,6);assert.equal(sanitizeSettings({...s,musicVolume:999}).musicVolume,.65);
const engineUrl=await compile('src/audio/tunnel/TunnelRadio.ts',[["from './radioMix'",`from '${mixUrl}'`]]);
const {TunnelRadio}=await import(engineUrl);
class Param{value=0;targets=[];cancelAndHoldAtTime(){}cancelScheduledValues(){}setTargetAtTime(v,t,tau){this.value=v;this.targets.push({v,t,tau});}}
class Node{gain=new Param();frequency=new Param();Q=new Param();connect(destination){this.destination=destination;}disconnect(){this.disconnected=true;}}
class Source extends Node{start(_t,offset){this.offset=offset;this.running=true;}stop(){this.running=false;queueMicrotask(()=>this.onended?.());}}
class Context{state='suspended';currentTime=0;destination=new Node();sources=[];resumes=0;createGain(){return new Node();}createBiquadFilter(){return new Node();}createBufferSource(){const s=new Source();this.sources.push(s);return s;}async decodeAudioData(){return {duration:32};}async resume(){this.resumes++;if(this.denied)throw Error('NotAllowedError');this.state='running';}async suspend(){this.state='suspended';}async close(){this.state='closed';}}
const flush=async()=>{for(let i=0;i<60;i++)await Promise.resolve();};
function setup(urls=Array.from({length:6},(_,i)=>`track-${i}`),options={}){
 const ctx=new Context(),requests=[],timers=new Map();let id=0,contexts=0,active=0,maxActive=0;
 const host={createContext(){contexts++;return ctx;},fetch:async(url,{signal})=>{
  requests.push(url);active++;maxActive=Math.max(maxActive,active);
  try{if(options.pending)return await new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted'))));return {ok:!options.fail,status:404,arrayBuffer:async()=>new ArrayBuffer(4)};}finally{active--;}
 },timer(fn){timers.set(++id,fn);return id;},clear(key){timers.delete(key);}};
 const radio=new TunnelRadio(starts,urls,options.noise===false?null:'static',[0,0,0,0,0,0],()=>{},host);
 return {radio,ctx,requests,timers,contexts:()=>contexts,maxActive:()=>maxActive,runTimers:()=>{for(const [key,fn]of [...timers]){timers.delete(key);fn();}}};
}
{
 const t=setup();t.radio.setState(true);t.radio.position(-44);assert.equal(t.requests.length,0,'no context/download before gesture');
 await t.radio.unlock();await flush();assert.equal(t.contexts(),1);assert.equal(t.requests[0],'track-1');assert.equal(t.maxActive(),1,'serial loading');assert.equal(t.radio.status().loaded.length,3);
 const count=t.ctx.sources.length;t.radio.position(-44);await flush();assert.equal(t.ctx.sources.length,count,'stationary camera does not restart music');
 t.ctx.currentTime=9;t.radio.setState(false);t.runTimers();await flush();assert.equal(t.ctx.state,'suspended');assert.ok(t.ctx.sources.every(s=>!s.running));
 t.radio.setState(true);await flush();assert.equal(t.ctx.state,'running');assert.ok(t.ctx.sources.at(-1).offset>=9,'resume at retained offset');
 t.radio.position(-76.5);await flush();assert.ok(t.ctx.sources.filter(s=>s.running).length<=2,'one station plus static');assert.ok(t.radio.status().loaded.length<=3);
 t.radio.setState(true,true);await flush();assert.equal(t.ctx.state,'suspended');assert.ok(t.ctx.sources.every(s=>!s.running));
 t.radio.setState(true,false);await flush();t.radio.position(-195);await flush();assert.ok(t.radio.status().loaded.length<=3);assert.equal(t.contexts(),1);
 t.radio.dispose();await flush();assert.equal(t.ctx.state,'closed');assert.ok(t.ctx.sources.every(s=>!s.running));assert.equal(t.timers.size,0);
}
{
 const t=setup(Array(6).fill(null));await t.radio.unlock();t.radio.setState(true);await flush();assert.ok(t.ctx.sources.every(s=>!s.running),'no noise alone when music assets are absent');assert.equal(t.requests.filter(r=>r!=='static').length,0);t.radio.dispose();
}
{
 const t=setup(undefined,{pending:true});t.radio.setState(true);await t.radio.unlock();await flush();t.radio.dispose();await flush();assert.equal(t.ctx.state,'closed');assert.equal(t.ctx.sources.length,0,'stale download cannot resurrect disposed radio');
}
{
 const t=setup(undefined,{fail:true});t.radio.setState(true);await t.radio.unlock();await flush();assert.ok(t.radio.status().errors.length);const requests=t.requests.length;t.radio.position(-10);await flush();assert.equal(t.requests.length,requests,'failed asset is not retried on every frame');t.radio.dispose();
}
{
 const t=setup();t.ctx.denied=true;t.radio.setState(true);await t.radio.unlock();assert.equal(t.requests.length,0);assert.equal(t.radio.status().state,'locked');t.ctx.denied=false;await t.radio.unlock();await flush();assert.equal(t.contexts(),1);assert.ok(t.requests.length);t.radio.dispose();
}
{
 const t=setup(undefined,{noise:false});t.radio.setState(true);t.radio.position(starts[1]);await t.radio.unlock();await flush();
 assert.equal(t.ctx.sources.filter(source=>source.running).length,1,'missing noise never enables musical overlap');t.radio.dispose();
}
{
 const t=setup();t.radio.setState(true);t.radio.position(-12);await t.radio.unlock();await flush();
 t.radio.navigate(5,starts[5]);await flush();
 for(let step=1;step<=50;step++){
  t.ctx.currentTime=step*.06;t.radio.position(starts[5]);t.runTimers();await flush();
  assert.ok(t.ctx.sources.filter(source=>source.running&&source.destination.destination===t.radio.music).length<=1,'exclusive music during header tuning');
  if(step===15){assert.ok(t.radio.noise?.source.running,'radio connects while music is absent');assert.equal(t.radio.voices.size,0);}
 }
 assert.equal(t.radio.status().station,5);assert.deepEqual([...t.radio.voices.keys()],[5]);assert.equal(t.radio.noise,null,'header destination never remains in interference');
 // Fast scroll gets the same minimum-duration connector even after arriving immediately.
 t.radio.position(-120);await flush();const started=t.ctx.currentTime;t.ctx.currentTime=started+1;t.runTimers();await flush();assert.equal(t.radio.voices.size,0);assert.ok(t.radio.noise);assert.equal(t.radio.noise.source.offset,0,'every connector restarts the selected gesture');
 t.ctx.currentTime=started+3;t.runTimers();await flush();assert.deepEqual([...t.radio.voices.keys()],[3]);assert.equal(t.radio.noise,null);
 // Reversing or rapidly changing the header destination replaces the pending station.
 t.radio.navigate(1,starts[1]);await flush();t.ctx.currentTime+=1;t.runTimers();await flush();t.radio.navigate(4,starts[4]);t.radio.position(starts[4]);await flush();t.ctx.currentTime+=3;t.runTimers();await flush();assert.deepEqual([...t.radio.voices.keys()],[4]);
 // Header travel cannot finish tuning early while the camera is still elsewhere.
 t.radio.navigate(2,starts[2]);await flush();t.ctx.currentTime+=3;t.runTimers();await flush();assert.equal(t.radio.voices.size,0);assert.ok(t.radio.noise);
 t.radio.position(starts[2]);await flush();assert.deepEqual([...t.radio.voices.keys()],[2]);assert.equal(t.radio.noise,null);
 t.radio.dispose();assert.equal(t.timers.size,0);
}
{
 globalThis.window=new EventTarget();
 const storeURL=await compile('src/arcade/store.ts',[[/from ["']react["']/,`from '${import.meta.resolve('react')}'`]]);
 const {arcade,tunnelMusicAllowed}=await import(storeURL),camera={currentZ:-12,targetZ:-12,velocityZ:0};
 assert.equal(tunnelMusicAllowed(arcade.get()),true);arcade.open(0,camera);assert.equal(arcade.get().phase,'intro');assert.equal(tunnelMusicAllowed(arcade.get()),true,'opening intro must preserve tunnel music');
 arcade.phase('playing');assert.equal(tunnelMusicAllowed(arcade.get()),false);arcade.phase('results');assert.equal(tunnelMusicAllowed(arcade.get()),false);arcade.phase('intro');assert.equal(tunnelMusicAllowed(arcade.get()),true);arcade.close();assert.equal(tunnelMusicAllowed(arcade.get()),true);
}
{
 const t=setup();t.radio.position(starts[1]-.5);await t.radio.unlock();await flush();
 t.radio.shutter(true);t.radio.setState(true);t.radio.position(starts[1]-.5);await flush();
 assert.equal(t.requests[0],'track-0','opening must load Cruiser first despite the Orbit teaser camera');
 assert.equal(t.radio.voices.size,0);assert.ok(t.radio.noise,'opening starts with the real radio loop');
 t.ctx.currentTime=.8;t.runTimers();await flush();assert.equal(t.radio.voices.size,0,'no decade during initial radio');
 t.radio.position(starts[0]);t.ctx.currentTime=2.2;t.runTimers();await flush();assert.deepEqual([...t.radio.voices.keys()],[0]);assert.equal(t.radio.noise,null);
 assert.ok(t.ctx.sources.filter(source=>source.running&&source.destination.destination===t.radio.music).length===1);
 t.radio.shutter(false);t.radio.setState(false);t.runTimers();await flush();
 t.radio.position(starts[1]);t.radio.shutter(true);t.radio.setState(true);await flush();t.ctx.currentTime+=3;t.runTimers();await flush();
 assert.ok(!t.radio.voices.has(1),'reopening must not leak the teaser music either');t.radio.dispose();
}
// Production paths are six independent small AACs, never game audio or WAV masters.
const assetsUrl=await compile('src/audio/tunnel/assets.ts');
const {TUNNEL_RADIO_ASSETS,TUNNEL_INTERFERENCE_SRC}=await import(assetsUrl);
assert.equal(TUNNEL_RADIO_ASSETS.length,6);assert.equal(TUNNEL_INTERFERENCE_SRC,'audio/tunnel/radio-tuning-28-30.m4a');
const tuningBytes=await fs.readFile('public/'+TUNNEL_INTERFERENCE_SRC);assert.equal(tuningBytes.toString('ascii',4,8),'ftyp');assert.ok(tuningBytes.length<40_000);
const tuningReport=JSON.parse(await fs.readFile('docs/audio/tunnel-interference-delivery.json','utf8'));assert.equal(tuningReport.selectionStartSeconds,28);assert.equal(tuningReport.selectionEndSeconds,30);assert.ok(tuningReport.outputSeconds>=1.9&&tuningReport.outputSeconds<=2);
let total=0;
for(const asset of TUNNEL_RADIO_ASSETS){
 assert.equal(asset.src,`audio/tunnel/${asset.id}.m4a`);const bytes=await fs.readFile('public/'+asset.src);
 assert.equal(bytes.toString('ascii',4,8),'ftyp');assert.ok(bytes.length<1_100_000);total+=bytes.length;
}
assert.ok(total<4_500_000);
console.log('PASS: spatial stations and reversed tuning, continuous boundary curves, exclusive station handoff, settings bounds, gesture gate, serial current-first loading, 3-track cache, one music voice + static, timed header/scroll connectors, fully tuned header anchors, intro/gameplay ownership, no idle restart, fade/suspend/resume offsets, hidden silence, cancellation, no failed-fetch loop, autoplay retry and disposal.');
