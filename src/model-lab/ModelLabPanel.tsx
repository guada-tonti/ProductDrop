import {useEffect,useRef,useState} from 'react';
import {useExperience} from '../store/experienceStore';
import {useRenderPolicy} from '../performance/RenderPolicy';
import {lab,useLab,ModelInfo,resetGesture,setLabRotation} from './state';
import {beginCapture,endCapture,clearCaptures,captureSummary,getRendererConditions} from './metrics';
import {COLLECTION_NAV} from '../data/launch';
const baseIds=['current','master','300k','150k','100k','50k'];
const pause=(ms:number,signal:AbortSignal)=>new Promise<void>((resolve,reject)=>{if(signal.aborted){reject(Error('Cancelado'));return;}const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);function abort(){clearTimeout(timer);reject(Error('Cancelado'));}signal.addEventListener('abort',abort,{once:true});});
export default function ModelLabPanel(){
 const state=useLab(),experience=useExperience(),latest=useRef(experience);latest.current=experience;
 const {activity}=useRenderPolicy();const [models,setModels]=useState<ModelInfo[]>([]),[report,setReport]=useState<ReturnType<typeof captureSummary>>([]),[saved,setSaved]=useState('');
 const conditions=useRef<Record<string,unknown>>({});const controller=useRef<AbortController|null>(null);
 useEffect(()=>{fetch('/__model-lab/manifest').then(r=>r.json()).then(data=>setModels(data.models)).catch(e=>lab.update({error:String(e)}));
  const condition=(event:Event)=>{conditions.current=(event as CustomEvent).detail;};
  const hidden=()=>{if(document.hidden)controller.current?.abort();};
  window.addEventListener('kampus:model-lab-conditions',condition);document.addEventListener('visibilitychange',hidden);
  return()=>{controller.current?.abort();window.removeEventListener('kampus:model-lab-conditions',condition);document.removeEventListener('visibilitychange',hidden);};
 },[]);
 const selected=models.find(m=>m.id===state.selected);
 function choose(id:string){if(!latest.current.threeDEnabled)latest.current.toggleThreeD();lab.select(id);activity.wake();}
 async function benchmark(all:boolean){
  const control=new AbortController();controller.current=control;const signal=control.signal;
  clearCaptures();setReport([]);setSaved('');lab.update({running:true,freezePose:false,error:''});
  const loads:Record<string,unknown>={};
  const waitFor=async(fn:()=>boolean,label:string)=>{const start=performance.now();while(!fn()){if(performance.now()-start>120000)throw Error(`Tiempo agotado: ${label}`);if(lab.get().status==='error')throw Error(lab.get().error);await pause(80,signal);}};
  const phase=async(id:string,name:string,rotation:boolean)=>{lab.update({message:`${id} · ${name}`});setLabRotation(rotation);beginCapture(id,name);activity.wake();await pause(2000,signal);endCapture();setReport(captureSummary());};
  try{
   if(!latest.current.threeDEnabled)latest.current.toggleThreeD();
   latest.current.setLaunchState('OPEN');await waitFor(()=>latest.current.canExplore,'apertura');
   const ids=all?models.map(model=>model.id):[lab.get().selected];
   for(const id of ids){
    latest.current.closeInspection();latest.current.jumpToPosition(COLLECTION_NAV[1].cameraZ);
    lab.update({message:`Cargando ${id}`});lab.select(id);
    // Force a fresh load for the first/current entry too: the panel replaces its key below.
    activity.wake();await waitFor(()=>lab.get().status==='ready'&&lab.get().selected===id,'carga de '+id);
    await waitFor(()=>Math.abs(latest.current.cameraStateRef.current.currentZ-COLLECTION_NAV[1].cameraZ)<.001,'cámara');
    resetGesture();loads[id]=lab.get().load;await pause(3000,signal);
    await phase(id,'tunnel-float',false);await phase(id,'tunnel-drag',true);await phase(id,'tunnel-inertia',false);
    latest.current.inspectObject('retro-space-sneaker');await pause(2000,signal);
    await phase(id,'inspection-idle',false);await phase(id,'inspection-drag',true);await phase(id,'inspection-inertia',false);
   }
   await pause(250,signal);
   const results=captureSummary();setReport(results);
   const payload={created:new Date().toISOString(),conditions:{...conditions.current,...getRendererConditions()},models,loads,results,notes:['CPU: wall-clock JS/R3F/Three render submission, not whole-process utilization.','GPU: asynchronous EXT_disjoint_timer_query_webgl2 when available; null means unavailable.','Download: complete fetch to ArrayBuffer on localhost, no-store; not an internet prediction.','Parse: GLTF parsing/texture decode and bounds; first GPU upload excluded.','3s warmup, 2s per phase, fixed ORBIT entry camera, same renderer/materials and original loop.','Inspection idle can render zero frames by design; FPS=0 is sleep, not a rendering failure.']};
   const response=await fetch('/__model-lab/results',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!response.ok)throw Error('No se pudo guardar el informe');setSaved((await response.json()).saved);lab.update({message:'Medición completa'});
  }catch(error){lab.update({error:String(error),message:'Medición interrumpida'});}
  finally{endCapture();setLabRotation(false);lab.update({running:false});controller.current=null;activity.wake();}
 }
 return <details open style={{position:'fixed',right:16,top:80,zIndex:70,width:360,maxHeight:'78vh',overflow:'auto',padding:14,background:'#172938f5',color:'#f0e4ca',border:'1px solid #f0e4ca66',font:'12px monospace'}}>
  <summary>MODEL LAB · SOLO DESARROLLO</summary>
  <p>Predeterminado: modelo actual. Maestros y derivados se sirven únicamente en localhost.</p>
  <p>Derivados experimentales: hay artefactos de superficie. Comparar con el maestro antes de aprobar calidad.</p>
  <label>Modelo<select aria-label="Versión del modelo" disabled={state.running} value={baseIds.includes(state.selected)?state.selected:state.selected.split('-')[0]} onChange={e=>choose(e.target.value)} style={{display:'block',width:'100%',margin:'8px 0'}}>{models.filter(m=>baseIds.includes(m.id)).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
  {!['current','master'].includes(state.selected)&&<label>Normales<select aria-label="Mapa de normales" disabled={state.running} value={state.selected.includes('-')?state.selected.split('-')[1]:'original'} onChange={e=>choose(state.selected.split('-')[0]+(e.target.value==='original'?'':'-'+e.target.value))}>{['original','2k','4k'].filter(k=>k==='original'||models.some(m=>m.id===state.selected.split('-')[0]+'-'+k)).map(k=><option key={k} value={k}>{k==='original'?'Original 512':`Bake real ${k.toUpperCase()}`}</option>)}</select></label>}
  <div style={{display:'flex',gap:6,margin:'10px 0',flexWrap:'wrap'}}>
   <button disabled={state.running} onClick={()=>{if(!experience.threeDEnabled)experience.toggleThreeD();experience.setLaunchState('OPEN');}}>Activar 3D / abrir</button>
   <button disabled={!experience.canExplore||state.running} onClick={()=>experience.jumpToPosition(COLLECTION_NAV[1].cameraZ)}>Ir a ORBIT</button>
   <button disabled={!experience.canExplore||state.running} onClick={()=>experience.inspectedObjectId?experience.closeInspection():experience.inspectObject('retro-space-sneaker')}>{experience.inspectedObjectId?'Volver al túnel':'Inspeccionar'}</button>
  </div>
  <button disabled={state.running} aria-pressed={state.freezePose} onClick={()=>{lab.update({freezePose:!state.freezePose});resetGesture();activity.wake();}}>Pose fija para comparar</button>
  <p>{state.status} {state.message}</p>
  {selected&&<p>{(selected.bytes/1e6).toFixed(2)} MB · {selected.triangles.toLocaleString()} tri · {selected.vertices.toLocaleString()} vértices<br/>{selected.materials} material · {selected.drawCalls} draw del modelo · ~{selected.estimatedGpuMiB.toFixed(1)} MiB GPU<br/>{selected.textures.map(t=>`${t.role} ${t.width}×${t.height}`).join(' · ')}</p>}
  {state.load&&<p>Descarga local: {state.load.downloadMs.toFixed(0)} ms · parse: {state.load.parseMs.toFixed(0)} ms</p>}
  <div style={{display:'flex',gap:6}}><button disabled={state.running||!models.length} onClick={()=>benchmark(false)}>Medir seleccionado</button><button disabled={state.running||!models.length} onClick={()=>benchmark(true)}>Medir todas</button>{state.running&&<button onClick={()=>controller.current?.abort()}>Cancelar</button>}</div>
  <p>La prueba dura unos minutos y se cancela si ocultás esta pestaña. No mide vatios ni temperatura.</p>
  {state.error&&<p role="alert" style={{color:'#ff9d84'}}>{state.error}</p>}{saved&&<p>Guardado: .local-models/reports/{saved}</p>}
  {report.length>0&&<details><summary>Resultados por fase ({report.length})</summary><table style={{fontSize:10,width:'100%'}}><thead><tr><th>Modelo / fase</th><th>FPS</th><th>CPU ms</th><th>GPU ms</th></tr></thead><tbody>{report.map(r=><tr key={r.model+r.phase}><td>{r.model}<br/>{r.phase}</td><td>{r.fps.toFixed(1)}</td><td>{r.cpuMeanMs?.toFixed(2)??'reposo'}</td><td>{r.gpuMeanMs?.toFixed(2)??'N/D'}</td></tr>)}</tbody></table></details>}
 </details>;
}
