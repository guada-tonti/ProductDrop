import React, {useEffect,useState} from 'react';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import {useRenderPolicy} from '../../../performance/RenderPolicy';
import {useExperience} from '../../../store/experienceStore';
import {TunnelObjectConfig} from '../../../types/experience';
import {MODEL_LAB,lab,useLab} from '../../../model-lab/state';
export const SNEAKER_MODEL_URL=`${import.meta.env.BASE_URL}models/retro-space-sneaker.glb`;
export function disposeModel(scene:THREE.Object3D){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 scene.traverse(node=>{const mesh=node as THREE.Mesh;if(mesh.geometry)geometries.add(mesh.geometry);if(mesh.material)(Array.isArray(mesh.material)?mesh.material:[mesh.material]).forEach(m=>materials.add(m));});
 materials.forEach(material=>Object.values(material).forEach(value=>{if(value instanceof THREE.Texture)textures.add(value);}));
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>{t.dispose();const image=t.source?.data;if(image&&typeof image.close==='function')image.close();});scene.clear();
}
const GltfAsset:React.FC<{url:string;id:string;selection?:string}>=({url,id,selection})=>{
 const [asset,setAsset]=useState<{model:THREE.Group;scale:number;offset:THREE.Vector3}|null>(null);
 const {inspectedObjectId}=useExperience();const {activity}=useRenderPolicy();
 useEffect(()=>{
  const controller=new AbortController();let owned:THREE.Group|undefined;const start=performance.now();
  (async()=>{
   const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error(`GLB HTTP ${response.status}`);
   const bytes=await response.arrayBuffer(),downloaded=performance.now();if(controller.signal.aborted)return;
   const gltf=await new GLTFLoader().parseAsync(bytes,new URL('.',new URL(url,location.href)).href);
   if(controller.signal.aborted){disposeModel(gltf.scene);return;}owned=gltf.scene;
   // The new source is authored ~27.68 degrees off the current shoe's long axis.
   // Canonicalize that source basis once; all candidate versions use the same calibration.
   if(selection&&selection!=='current')owned.rotation.y=-27.6835860533*Math.PI/180;
   const bounds=new THREE.Box3().setFromObject(owned),size=bounds.getSize(new THREE.Vector3());
   setAsset({model:owned,scale:2.8/Math.max(size.x,size.y,size.z),offset:bounds.getCenter(new THREE.Vector3()).negate()});
   if(selection)lab.loaded(selection,{downloadMs:downloaded-start,parseMs:performance.now()-downloaded,totalMs:performance.now()-start});activity.wake();
  })().catch(error=>{if(!controller.signal.aborted){if(selection)lab.failed(selection,String(error));else console.error('Model could not load',error);}});
  return()=>{controller.abort();if(owned)disposeModel(owned);};
 },[url,selection,activity]);
 const order=inspectedObjectId===id?2:0;
 useEffect(()=>{asset?.model.traverse(node=>{node.renderOrder=order;});activity.wake();},[asset,order,activity]);
 if(!asset)return null;
 return <group renderOrder={order} scale={asset.scale}><group renderOrder={order} position={asset.offset}><primitive object={asset.model}/></group></group>;
};
const LabAsset:React.FC<{config:TunnelObjectConfig}>=({config})=>{const {selected,revision}=useLab();return <GltfAsset key={selected+revision} selection={selected} id={config.id} url={`/__model-lab/models/${selected}.glb`}/>;};
export const ObjectAssetRenderer:React.FC<{config:TunnelObjectConfig}>=({config})=>MODEL_LAB?<LabAsset config={config}/>:<GltfAsset key={config.modelUrl} id={config.id} url={config.modelUrl??SNEAKER_MODEL_URL}/>;
