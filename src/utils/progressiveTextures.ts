import * as THREE from 'three';
type Done=(texture:THREE.Texture)=>void;
type Task={url:string;priority:number;controller:AbortController;listeners:Set<Done>;warm:boolean};
const pending:Task[]=[];
const tasks=new Map<string,Task>();
// Only the four entry assets may wait decoded behind the shutter, with no GPU allocation.
const warmed=new Map<string,THREE.Texture>();
let busy=false;
async function pump(){
  if(busy)return;
  pending.sort((a,b)=>a.priority-b.priority);
  const task=pending.shift();if(!task)return;
  busy=true;let blobUrl:string|undefined;
  try{
    const response=await fetch(task.url,{signal:task.controller.signal});
    if(!response.ok)throw Error(`Image HTTP ${response.status}`);
    blobUrl=URL.createObjectURL(await response.blob());
    const image=new Image();image.decoding='async';image.src=blobUrl;await image.decode();
    if(!task.controller.signal.aborted){
      const texture=new THREE.Texture(image);texture.colorSpace=THREE.SRGBColorSpace;
      texture.needsUpdate=true;
      if(task.listeners.size){
        [...task.listeners].forEach((done,i)=>done(i===0?texture:texture.clone()));
      }else if(task.warm){
        warmed.set(task.url,texture);
        while(warmed.size>4){const oldest=warmed.keys().next().value!;warmed.get(oldest)!.dispose();warmed.delete(oldest);}
      }else texture.dispose();
    }
  }catch(error){if(!task.controller.signal.aborted)console.warn('Campaign image could not load',task.url,error);}
  finally{if(blobUrl)URL.revokeObjectURL(blobUrl);if(tasks.get(task.url)===task)tasks.delete(task.url);busy=false;setTimeout(pump,16);}
}
function enqueue(url:string,priority:number,warm:boolean,done?:Done){
  const ready=warmed.get(url);
  if(ready){if(done){warmed.delete(url);done(ready);}return ()=>{};}
  let task=tasks.get(url);
  if(!task||task.controller.signal.aborted){
    task={url,priority,warm,controller:new AbortController(),listeners:new Set()};
    tasks.set(url,task);pending.push(task);
  }else{task.priority=Math.min(task.priority,priority);task.warm ||= warm;}
  if(done)task.listeners.add(done);
  void pump();
  const owned=task;
  return ()=>{
    if(done)owned.listeners.delete(done);
    if(!owned.listeners.size&&!owned.warm){
      owned.controller.abort();const index=pending.indexOf(owned);if(index>=0)pending.splice(index,1);
      if(tasks.get(url)===owned)tasks.delete(url);
    }
  };
}
/** Preload only a bounded entry set; consumers join in-flight work or take the warm texture. */
export function preloadEntryTexture(url:string,priority:number){enqueue(url,priority,true);}
/** One fetch/decode at a time. Cancel unneeded work; transfer texture ownership to the mesh. */
export function queueTexture(url:string,priority:number,done:Done){return enqueue(url,priority,false,done);}
