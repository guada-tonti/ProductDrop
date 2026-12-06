import React from 'react';
import * as THREE from 'three';
import { useExperience } from '../../store/experienceStore';
/** Toggles only corridor surfaces; the product's original PBR materials/lights stay intact. */
export const TunnelSurfaceMaterial:React.FC<{map?:THREE.Texture;color?:string;emissive?:string;emissiveMap?:THREE.Texture;emissiveIntensity?:number;roughness?:number;metalness?:number}> = (props) => {
  const {tunnelShine}=useExperience();
  return tunnelShine ? <meshStandardMaterial {...props}/> : <meshBasicMaterial map={props.map} color={props.color??'#ffffff'} toneMapped={false}/>;
};
