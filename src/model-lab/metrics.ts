import * as THREE from 'three';
interface Sample{at:number;cpuMs:number;calls:number;triangles:number;geometries:number;textures:number;}
interface Capture{id:number;model:string;phase:string;started:number;ended?:number;samples:Sample[];gpu:number[];}
interface TimerExtension{TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number;}
let currentRenderer:THREE.WebGLRenderer|undefined;
export function getRendererConditions(){return currentRenderer?rendererConditions(currentRenderer):{};}
let serial=0,active:Capture|null=null;const captures:Capture[]=[];
let context:WebGL2RenderingContext|undefined,extension:TimerExtension|null= null;
const pending:{query:WebGLQuery;capture:Capture}[]=[];
export function beginCapture(model:string,phase:string){active={id:++serial,model,phase,started:performance.now(),samples:[],gpu:[]};captures.push(active);}
export function endCapture(){if(active)active.ended=performance.now();active=null;}
export function clearCaptures(){active=null;captures.length=0;}
export function measureLabFrame(renderer:THREE.WebGLRenderer,render:()=>void){
 currentRenderer=renderer;
 const gl=renderer.getContext() as WebGL2RenderingContext;
 if(context!==gl){context=gl;extension=gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null;}
 const disjoint=extension&&gl.getParameter(extension.GPU_DISJOINT_EXT);
 for(let i=pending.length-1;i>=0;i--){const job=pending[i];if(gl.getQueryParameter(job.query,gl.QUERY_RESULT_AVAILABLE)){
  if(!disjoint)job.capture.gpu.push(gl.getQueryParameter(job.query,gl.QUERY_RESULT)/1e6);
  gl.deleteQuery(job.query);pending.splice(i,1);
 }}
 const capture=active;
 const query=capture&&extension&&!disjoint&&pending.length<8?gl.createQuery():null;
 if(query)gl.beginQuery(extension!.TIME_ELAPSED_EXT,query);
 const started=performance.now();
 try{render();}finally{
  const cpuMs=performance.now()-started;
  if(query){gl.endQuery(extension!.TIME_ELAPSED_EXT);pending.push({query,capture:capture!});}
  if(capture)capture.samples.push({at:started,cpuMs,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
 }
}
const mean=(values:number[])=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
const percentile=(values:number[],p:number)=>values.length?[...values].sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))]:null;
export function captureSummary(){return captures.map(c=>{
 const elapsed=(c.ended??performance.now())-c.started,s=c.samples;
 return{model:c.model,phase:c.phase,elapsedMs:elapsed,frames:s.length,fps:s.length*1000/elapsed,activeFps:s.length>1?(s.length-1)*1000/(s[s.length-1].at-s[0].at):0,renderCpuDutyPercent:s.reduce((n,x)=>n+x.cpuMs,0)/elapsed*100,gpuDutyPercent:c.gpu.length?c.gpu.reduce((n,x)=>n+x,0)/elapsed*100:null,cpuMeanMs:mean(s.map(x=>x.cpuMs)),cpuP95Ms:percentile(s.map(x=>x.cpuMs),.95),gpuMeanMs:mean(c.gpu),gpuP95Ms:percentile(c.gpu,.95),gpuSamples:c.gpu.length,sceneDrawCalls:mean(s.map(x=>x.calls)),residentSceneGeometries:mean(s.map(x=>x.geometries)),residentSceneTextures:mean(s.map(x=>x.textures)),sceneTriangles:mean(s.map(x=>x.triangles)),frameIntervalP95Ms:percentile(s.slice(1).map((x,i)=>x.at-s[i].at),.95)};
 });}
export function rendererConditions(renderer:THREE.WebGLRenderer){const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');return{cssViewport:[innerWidth,innerHeight],drawingBuffer:[renderer.domElement.width,renderer.domElement.height],pixelRatio:renderer.getPixelRatio(),webgl:gl.getParameter(gl.VERSION),renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),gpuTimerAvailable:!!extension,visibility:document.visibilityState,userAgent:navigator.userAgent};}
