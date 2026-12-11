import {useSyncExternalStore} from 'react';
import type {DragRotation} from '../interaction/DragRotation';
export const MODEL_LAB=import.meta.env.DEV&&new URLSearchParams(location.search).get('modelLab')==='1';
export interface ModelInfo{id:string;label:string;file:string;bytes:number;triangles:number;vertices:number;materials:number;drawCalls:number;textures:{width:number;height:number;bytes:number;role:string}[];estimatedGpuMiB:number;}
export interface LoadInfo{downloadMs:number;parseMs:number;totalMs:number;}
let snapshot={selected:'current',revision:0,freezePose:false,status:'idle',load:null as LoadInfo|null,error:'',running:false,message:''};
const listeners=new Set<()=>void>();
function update(patch:Partial<typeof snapshot>){snapshot={...snapshot,...patch};listeners.forEach(fn=>fn());}
export const lab={get:()=>snapshot,subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};},select(id:string){update({selected:id,revision:snapshot.revision+1,status:'loading',load:null,error:''});resetGesture();},loaded(id:string,load:LoadInfo){if(snapshot.selected===id)update({status:'ready',load});},failed(id:string,error:string){if(snapshot.selected===id)update({status:'error',error});},update};
export function useLab(){return useSyncExternalStore(lab.subscribe,lab.get);}
let reset=0,seenReset=-1;let gesture:{active:boolean;start:number;id:number}={active:false,start:0,id:0};
let modelStart=0;
export function resetGesture(){reset++;modelStart=performance.now();gesture.active=false;}
export function labElapsed(){return (performance.now()-modelStart)/1000;}
export function setLabRotation(active:boolean){gesture={active,start:performance.now(),id:gesture.id+1};window.dispatchEvent(new Event('kampus:model-lab-wake'));}
export function applyLabGesture(ds:DragRotation){
 if(seenReset!==reset){Object.assign(ds,{pointerId:null,currentYaw:0,currentPitch:0,targetYaw:0,targetPitch:0,velocityYaw:0,velocityPitch:0});seenReset=reset;}
 if(gesture.active){const t=(performance.now()-gesture.start)/1000;if(ds.pointerId!==-999)ds.begin(-999,0,0,performance.now());ds.move(-999,65*Math.sin(t*1.4),25*Math.sin(t*1.1),performance.now());}
 else if(ds.pointerId===-999)ds.end(-999,performance.now());
 return gesture.active;
}
