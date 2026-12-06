import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { queueTexture } from '../../../utils/progressiveTextures';
import { useRenderPolicy } from '../../../performance/RenderPolicy';

/** Temporary photographic asset, not a generated model. Owns and releases its texture. */
export const ProductImage:React.FC<{url:string;inspected:boolean}> = ({url,inspected}) => {
  const [texture,setTexture]=useState<THREE.Texture|null>(null);
  const {activity}=useRenderPolicy();
  useEffect(()=>{
    let owned:THREE.Texture|undefined;
    const cancel=queueTexture(url,0,loaded=>{
      owned=loaded;loaded.anisotropy=8;setTexture(loaded);activity.wake();
    });
    return ()=>{cancel();owned?.dispose();};
  },[url,activity]);
  if(!texture)return null;
  return <mesh renderOrder={inspected?2:0} position={[0,-.13,0]}>
    <planeGeometry args={[2.8,3.5]}/>
    <meshBasicMaterial map={texture} transparent side={THREE.DoubleSide} alphaTest={.01} depthWrite={false} toneMapped={false}/>
  </mesh>;
};
