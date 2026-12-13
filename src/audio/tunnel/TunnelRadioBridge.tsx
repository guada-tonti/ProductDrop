import {createContext,useContext,useEffect,useRef,useState,type MutableRefObject,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {COLLECTION_NAV} from '../../data/launch';
import {useExperience} from '../../store/experienceStore';
import {arcade,useArcade,tunnelMusicAllowed} from '../../arcade/store';
import {TunnelRadio,type RadioStatus} from './TunnelRadio';
import {DEFAULT_RADIO_SETTINGS,type RadioSettings} from './radioMix';
import {TUNNEL_RADIO_ASSETS,TUNNEL_INTERFERENCE_SRC} from './assets';
import './radioLab.css';
const RadioContext=createContext<MutableRefObject<TunnelRadio|null>|null>(null);
const initial:RadioStatus={state:'locked',loaded:[],missing:[0,1,2,3,4,5],errors:[],station:0,interferenceReady:false,noiseLevelDb:null};
export function TunnelRadioProvider({children}:{children:ReactNode}){
  const engine=useRef<TunnelRadio|null>(null),objectURLs=useRef(new Map<number,string>());
  const {launchState}=useExperience();const state=useArcade();
  const [status,setStatus]=useState(initial),[settings,setSettings]=useState({...DEFAULT_RADIO_SETTINGS});
  const videoPlaying=useRef(false),stateRef=useRef({launchState,sound:state.soundEnabled});
  stateRef.current={launchState,sound:state.soundEnabled};
  const lab=new URLSearchParams(location.search).get('radioLab')==='1';
  useEffect(()=>{
    const url=(src:string|null)=>src?`${import.meta.env.BASE_URL}${src}`:null;
    const radio=new TunnelRadio(COLLECTION_NAV.map(s=>s.zStart),TUNNEL_RADIO_ASSETS.map(a=>url(a.src)),url(TUNNEL_INTERFERENCE_SRC),TUNNEL_RADIO_ASSETS.map(a=>a.trimDb),setStatus,undefined,lab);
    engine.current=radio;
    const update=()=>radio.setState(stateRef.current.launchState==='OPEN'&&arcade.get().soundEnabled&&tunnelMusicAllowed(arcade.get())&&!videoPlaying.current,document.hidden);
    const unlock=(event:Event)=>{if(event.isTrusted&&arcade.get().soundEnabled&&!document.hidden)void radio.unlock();};
    const shutter=(event:Event)=>{stateRef.current.launchState=(event as CustomEvent<'OPEN'|'CLOSED'>).detail;radio.shutter(stateRef.current.launchState==='OPEN');update();};
    const videos=()=>{videoPlaying.current=[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended&&!v.muted&&v.volume>0);update();};
    const navigate=(event:Event)=>{const {index,z}=(event as CustomEvent<{index:number;z:number}>).detail;radio.navigate(index,z);};
    const scroll=(event:Event)=>{if(!(event.target instanceof Element&&event.target.closest('.radio-lab')))radio.scroll();};
    window.addEventListener('kampus:tunnel-navigate',navigate);
    window.addEventListener('wheel',scroll,{passive:true});window.addEventListener('touchmove',scroll,{passive:true});
    const unsubscribe=arcade.subscribe(update);
    window.addEventListener('pointerdown',unlock,{capture:true});window.addEventListener('keydown',unlock,{capture:true});
    window.addEventListener('kampus:shutter-change',shutter);
    document.addEventListener('visibilitychange',update);
    for(const event of ['play','pause','ended','volumechange','emptied'])document.addEventListener(event,videos,true);
    update();setStatus(radio.status());
    return()=>{
      window.removeEventListener('kampus:tunnel-navigate',navigate);window.removeEventListener('wheel',scroll);window.removeEventListener('touchmove',scroll);
      unsubscribe();window.removeEventListener('pointerdown',unlock,true);window.removeEventListener('keydown',unlock,true);window.removeEventListener('kampus:shutter-change',shutter);document.removeEventListener('visibilitychange',update);
      for(const event of ['play','pause','ended','volumechange','emptied'])document.removeEventListener(event,videos,true);
      radio.dispose();engine.current=null;objectURLs.current.forEach(url=>URL.revokeObjectURL(url));objectURLs.current.clear();
    };
  },[]);
  useEffect(()=>{engine.current?.setState(launchState==='OPEN'&&state.soundEnabled&&tunnelMusicAllowed(state)&&!videoPlaying.current,document.hidden);},[launchState,state.soundEnabled,state.index,state.phase]);
  useEffect(()=>{engine.current?.configure(settings);},[settings]);
  const change=(key:keyof RadioSettings,value:number|boolean)=>setSettings(current=>({...current,[key]:value}));
  const load=(index:number,file?:File)=>{
    const previous=objectURLs.current.get(index);if(previous)URL.revokeObjectURL(previous);
    const url=file?URL.createObjectURL(file):null;if(url)objectURLs.current.set(index,url);else objectURLs.current.delete(index);
    engine.current?.setAsset(index,url);
  };
  return <RadioContext.Provider value={engine}>
    {children}
    {lab&&state.index===null&&<details className="radio-lab">
      <summary>RADIO LAB · {TUNNEL_RADIO_ASSETS[status.station].name}</summary>
      <div className="radio-lab-body">
        <p>Bus exclusivo del túnel · {status.state==='ready'?'habilitado':status.state==='locked'?'requiere clic':status.state==='unavailable'?'assets pendientes':'en pausa'}</p>
        <button type="button" onClick={()=>{if(arcade.get().soundEnabled)void engine.current?.unlock();}}>Activar radio</button>
        <p aria-live="off">Señal de radio: {status.noiseLevelDb===null?"en espera":`${status.noiseLevelDb} dBFS`}</p>
        {([
          ['musicVolume','Volumen música',0,.65,.01],['interferenceVolume','Volumen interferencia',0,.2,.005],
          ['transitionWidth','Zona de transición (unidades)',1,14,.5],['filterIntensity','Intensidad de filtros',0,1,.05],['smoothing','Suavizado (segundos)',.04,1,.02],['tuningSeconds','Duración de sintonización (segundos)',.8,5,.1],
        ] as const).map(([key,label,min,max,step])=><label key={key}>{label} <output>{settings[key].toFixed(2)}</output><input type="range" min={min} max={max} step={step} value={settings[key]} onChange={e=>change(key,Number(e.target.value))}/></label>)}
        <label><input type="checkbox" checked={settings.interference} onChange={e=>change('interference',e.target.checked)}/> Interferencia de radio (siempre una sola década)</label>
        <button type="button" onClick={()=>setSettings({...DEFAULT_RADIO_SETTINGS})}>Restablecer ajustes</button>
        <p>{status.missing.length?'Faltan algunas pistas.':'Las seis pistas del túnel están instaladas.'} Podés probar reemplazos locales; no se suben y se liberan al salir.</p>
        {!status.interferenceReady&&<p>Interferencia pendiente: se usa un fundido sin superponer décadas hasta cargar el loop.</p>}
        {TUNNEL_RADIO_ASSETS.map((asset,index)=><label key={asset.id}>{asset.name} {status.loaded.includes(index)?'· cargada':status.missing.includes(index)?'· pendiente':''}<input type="file" accept="audio/*" onChange={e=>load(index,e.target.files?.[0])}/></label>)}
        <label>Interferencia en loop<input type="file" accept="audio/*" onChange={e=>load(-1,e.target.files?.[0])}/></label>
        {status.errors.length>0&&<p role="status">{status.errors.join(' · ')}</p>}
      </div>
    </details>}
  </RadioContext.Provider>;
}
/** Read the actual camera after CameraRig, on its existing frames. No extra RAF or wake. */
export function TunnelRadioPosition(){
  const engine=useContext(RadioContext);
  useFrame(({camera})=>{engine?.current?.position(camera.position.z);});
  return null;
}
