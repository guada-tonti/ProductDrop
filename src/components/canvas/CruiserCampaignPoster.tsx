import React, { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMPAIGN_PHOTOS, CampaignPhoto } from '../../data/campaignPhoto';
import { COLLECTION_NAV } from '../../data/launch';
import { queueTexture } from '../../utils/progressiveTextures';
import { keepCampaignPhoto } from '../../utils/photoResidency';
import { getSegmentAtZ, TUNNEL_WIDTH } from '../../data/scenes';
import { suppressObjectDragClick } from '../../interaction/objectGesture';
import { useRenderPolicy } from '../../performance/RenderPolicy';
import { InteractionMarker } from './InteractionMarker';
import { useExperience } from '../../store/experienceStore';

/** A static plane parallel to the real wall: perspective comes from the tunnel camera. */
const CampaignWallPoster:React.FC<{photo:CampaignPhoto;index:number}> = ({photo,index}) => {
  const [hovered,setHovered]=useState(false);
  const [texture,setTexture]=useState<THREE.Texture|null>(null);
  const {gl}=useThree();const {activity}=useRenderPolicy();
  const {canExplore,inspectedObjectId,campaignPhotoOpen,openCampaignPhoto,cameraStateRef}=useExperience();
  useEffect(()=>{
    let owned:THREE.Texture|undefined;
    const cancel=queueTexture(photo.url,Math.abs(cameraStateRef.current.currentZ-(COLLECTION_NAV[photo.sectionIndex].cameraZ-photo.depth)),loaded=>{
      owned=loaded;loaded.anisotropy=16;setTexture(loaded);activity.wake();
    });
    return ()=>{cancel();owned?.dispose();if(gl.domElement.style.cursor==='zoom-in')gl.domElement.style.cursor='';};
  },[activity,gl,photo.url]);
  useEffect(()=>{if(campaignPhotoOpen||!canExplore||inspectedObjectId){setHovered(false);if(gl.domElement.style.cursor==='zoom-in')gl.domElement.style.cursor='';}},[campaignPhotoOpen,canExplore,inspectedObjectId,gl]);
  const distance=cameraStateRef.current.currentZ-(COLLECTION_NAV[photo.sectionIndex].cameraZ-photo.depth);
  const interactive=distance>0&&distance<=14&&canExplore&&!inspectedObjectId&&!campaignPhotoOpen&&getSegmentAtZ(cameraStateRef.current.currentZ).id===COLLECTION_NAV[photo.sectionIndex].id;
  if(!texture)return null;
  return <mesh name={photo.id}
    position={[(photo.wall==='left'?-1:1)*(TUNNEL_WIDTH/2-.012),0,COLLECTION_NAV[photo.sectionIndex].cameraZ-photo.depth]}
    rotation={[0,photo.wall==='left'?Math.PI/2:-Math.PI/2,0]}
    onPointerOver={event=>{if(interactive){event.stopPropagation();setHovered(true);gl.domElement.style.cursor='zoom-in';}}}
    onPointerOut={()=>{setHovered(false);if(gl.domElement.style.cursor==='zoom-in')gl.domElement.style.cursor='';}}
    onClick={event=>{if(!interactive||event.delta>6||suppressObjectDragClick())return;event.stopPropagation();openCampaignPhoto(index);}}>
    <planeGeometry args={[4.4,4.4]}/>
    <meshBasicMaterial map={texture} toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/>
    {interactive&&<InteractionMarker action="VIEW GALLERY" name={`${photo.title} campaign ${index%3+1}`} position={[-.8,-.65,.02]} hovered={hovered} onActivate={()=>openCampaignPhoto(index)}/>}
  </mesh>;
};

/** Keep editorial textures only in the current/adjacent section; no extra frame loop. */
export const CruiserCampaignPoster:React.FC = () => {
  const {cameraStateRef}=useExperience();
  const currentZ=cameraStateRef.current.currentZ;
  return <>{CAMPAIGN_PHOTOS.map((photo,index)=>keepCampaignPhoto(currentZ,COLLECTION_NAV[photo.sectionIndex].cameraZ-photo.depth)
    ? <CampaignWallPoster key={photo.id} photo={photo} index={index}/> : null)}</>;
};
