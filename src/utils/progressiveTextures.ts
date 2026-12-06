import * as THREE from 'three';
type Task={url:string;priority:number;controller:AbortController;done:(texture:THREE.Texture)=>void};
const pending:Task[]=[];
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
      texture.needsUpdate=true;task.done(texture);
    }
  }catch(error){if(!task.controller.signal.aborted)console.warn('Campaign image could not load',task.url,error);}
  finally{if(blobUrl)URL.revokeObjectURL(blobUrl);busy=false;setTimeout(pump,16);}
}
/** One fetch/decode at a time. Cancel queued and in-flight work when its owner leaves. */
export function queueTexture(url:string,priority:number,done:Task['done']){
  const task={url,priority,done,controller:new AbortController()};pending.push(task);void pump();
  return ()=>{task.controller.abort();const index=pending.indexOf(task);if(index>=0)pending.splice(index,1);};
}
