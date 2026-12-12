import {configureEntryMaterial,entryMaterialKey} from '../../arcade/entryMaterial';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import {arcade,useArcade} from '../../arcade/store';
import {ENTRY_TYPES,ENTRY_PLACEMENTS,EntryType} from '../../arcade/entryPoints';
import {COLLECTION_NAV} from '../../data/launch';
import {TUNNEL_WIDTH} from '../../data/scenes';
import {queueTexture} from '../../utils/progressiveTextures';
import {useExperience} from '../../store/experienceStore';
import {useRenderPolicy} from '../../performance/RenderPolicy';
import {suppressObjectDragClick} from '../../interaction/objectGesture';
import {InteractionMarker} from './InteractionMarker';
import {buildEntryGeometry,propElevation} from '../../arcade/entryGeometry';

function Entry({index,type,geometry,texture,shadow,hovered}:{index:number;type:EntryType;geometry:THREE.BufferGeometry;texture:THREE.Texture;shadow:THREE.Texture;hovered:boolean}){
  const group=useRef<THREE.Group>(null);
  const wallFrame=useMemo(()=>{
    geometry.computeBoundingBox();
    const bounds=geometry.boundingBox!;
    // Extend the far edge so the protruding TV still has a visible border in perspective.
    const allowance=bounds.max.z*1.5;
    return {width:bounds.max.x-bounds.min.x+.34+allowance,height:bounds.max.y-bounds.min.y+.30,
      x:(bounds.min.x+bounds.max.x)/2,setback:allowance/2,y:(bounds.min.y+bounds.max.y)/2};
  },[geometry]);
  const {activity}=useRenderPolicy();
  const placement=ENTRY_PLACEMENTS[type];
  const z=COLLECTION_NAV[index].cameraZ-placement.depth;
  useEffect(()=>{
    if(!group.current)return;
    const value=hovered?1.025:1;
    return activity.track(gsap.to(group.current.scale,{x:value,y:value,z:1,duration:.18,ease:'power2.out',onUpdate:activity.wake}));
  },[hovered,activity]);
  return <group position={[(placement.wall==='left'?-1:1)*(TUNNEL_WIDTH/2-.045),propElevation(index,type),z]} rotation={[0,placement.wall==='left'?Math.PI/2:-Math.PI/2,0]}>
    {type==='screen'&&<mesh name={`tv-wall-frame-${index}`} position={[wallFrame.x+(placement.wall==='left'?1:-1)*wallFrame.setback,wallFrame.y,-.025]} raycast={()=>null}>
      <planeGeometry args={[wallFrame.width,wallFrame.height]}/>
      {/* Darken the actual wall colour, preserving its hue and current lighting. */}
      <meshBasicMaterial color="#000000" transparent opacity={.14} depthWrite={false} toneMapped={false}/>
    </mesh>}
    <mesh position={[0,type==='screen'?-.13:-.08,type==='screen'?.016:-.04]}
      rotation={[0,0,0]} raycast={()=>null}>
      <planeGeometry args={type==='screen'?[2.20,1.85]:[1.06,.82]}/>
      <meshBasicMaterial map={shadow} transparent opacity={type==='screen'?.37:.30} depthWrite={false} toneMapped={false}/>
    </mesh>
    <group ref={group}>
      <mesh name={`arcade-entry-${index}-${type}`} geometry={geometry} raycast={()=>null}>
        <meshStandardMaterial map={texture} vertexColors roughness={.8} metalness={0} onBeforeCompile={configureEntryMaterial} customProgramCacheKey={entryMaterialKey} toneMapped={false} color={hovered?'#ffffff':'#e8ebe8'} />
      </mesh>
    </group>
  </group>;
}
function EraEntries({index,shadow}:{index:number;shadow:THREE.Texture}){
  const geometries=useMemo(()=>ENTRY_TYPES.map(type=>buildEntryGeometry(index,type)),[index]);
  useEffect(()=>()=>{geometries.forEach(g=>g.dispose());},[geometries]);
  const [texture,setTexture]=useState<THREE.Texture|null>(null);
  const [stationHover,setStationHover]=useState(false);
  const {gl}=useThree();
  const hitArea=useMemo(()=>{
    const bounds=new THREE.Box3();
    ENTRY_TYPES.forEach((type,tile)=>{
      geometries[tile].computeBoundingBox();
      const part=geometries[tile].boundingBox!.clone();
      part.translate(new THREE.Vector3(0,propElevation(index,type)-propElevation(index,'screen'),0));
      bounds.union(part);
    });
    return {center:bounds.getCenter(new THREE.Vector3()),size:bounds.getSize(new THREE.Vector3())};
  },[geometries,index]);
  useEffect(()=>()=>{gl.domElement.style.cursor='';},[gl]);
  const {activity}=useRenderPolicy();
  const {cameraStateRef,canExplore,activeSegmentIndex,inspectedObjectId,campaignPhotoOpen}=useExperience();
  const arcadeOpen=useArcade().index!==null;
  const [passedProduct,setPassedProduct]=useState(false);
  const passedProductRef=useRef(false);
  useFrame(()=>{
    const passed=cameraStateRef.current.currentZ<COLLECTION_NAV[index].cameraZ-8;
    if(passed!==passedProductRef.current){passedProductRef.current=passed;setPassedProduct(passed);}
  });
  const placement=ENTRY_PLACEMENTS.screen,z=COLLECTION_NAV[index].cameraZ-placement.depth;
  const distance=cameraStateRef.current.currentZ-z;
  const interactive=canExplore&&activeSegmentIndex===index&&!inspectedObjectId&&!campaignPhotoOpen&&!arcadeOpen&&distance>0&&distance<25;
  const activate=()=>{if(interactive&&arcade.get().index===null){setStationHover(false);gl.domElement.style.cursor='';arcade.open(index,cameraStateRef.current);}};
  useEffect(()=>{if(!interactive){setStationHover(false);gl.domElement.style.cursor='';}},[interactive,gl]);
  useEffect(()=>{
    let owned:THREE.Texture|undefined;
    const cancel=queueTexture(`${import.meta.env.BASE_URL}campaign/arcade-entries/${COLLECTION_NAV[index].id}.webp`,
      Math.abs(cameraStateRef.current.currentZ-COLLECTION_NAV[index].cameraZ)+50,
      loaded=>{owned=loaded;loaded.anisotropy=4;setTexture(loaded);activity.wake();});
    return()=>{cancel();owned?.dispose();};
  },[index,activity,cameraStateRef]);
  if(!texture)return null;
  return <>
    {ENTRY_TYPES.map((type,tile)=><Entry key={type} index={index} type={type} geometry={geometries[tile]} texture={texture} shadow={shadow} hovered={stationHover}/>)}
    {interactive&&<group position={[(placement.wall==='left'?-1:1)*(TUNNEL_WIDTH/2-.045),propElevation(index,'screen'),z]} rotation={[0,placement.wall==='left'?Math.PI/2:-Math.PI/2,0]}>
      {/* One invisible raycast volume includes both props and the gap between them. */}
      <mesh name={`arcade-station-hit-area-${index}`} visible={false} position={hitArea.center}
        onPointerOver={e=>{e.stopPropagation();setStationHover(true);gl.domElement.style.cursor='pointer';}}
        onPointerOut={()=>{setStationHover(false);gl.domElement.style.cursor='';}}
        onClick={e=>{if(e.delta>6||suppressObjectDragClick())return;e.stopPropagation();activate();}}>
        <boxGeometry args={[hitArea.size.x,hitArea.size.y,hitArea.size.z]}/>
        <meshBasicMaterial/>
      </mesh>
      {passedProduct&&<InteractionMarker action="PLAY GAME" name={`${COLLECTION_NAV[index].name} / KAMPUS station`}
        position={[.35,-.30,.57]}
        hovered={stationHover} onActivate={activate}/>}
    </group>}
  </>;
}
/** Real low-poly meshes, merged by prop. Only current / adjacent packs are resident. */
export function ArcadeEntryPoints(){
  const {activeSegmentIndex}=useExperience();
  const shadow=useMemo(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d')!;const gradient=ctx.createRadialGradient(64,64,8,64,64,63);
    gradient.addColorStop(0,'#000e');gradient.addColorStop(.28,'#000b');gradient.addColorStop(.62,'#0004');gradient.addColorStop(1,'#0000');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    return new THREE.CanvasTexture(canvas);
  },[]);
  useEffect(()=>()=>shadow.dispose(),[shadow]);
  return <>{COLLECTION_NAV.filter(e=>Math.abs(e.index-activeSegmentIndex)<=1).map(e=><EraEntries key={e.id} index={e.index} shadow={shadow}/>)}</>;
}
