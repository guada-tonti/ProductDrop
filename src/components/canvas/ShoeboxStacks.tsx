import {arcade} from '../../arcade/store';
import {InteractionMarker} from './InteractionMarker';
import {useRenderPolicy} from '../../performance/RenderPolicy';
import {ThreeEvent,useThree} from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CAMPAIGN_EDITIONS, CampaignEdition } from '../../data/campaign';
import { COLLECTION_NAV } from '../../data/launch';
import { getSegmentAtZ, TUNNEL_HEIGHT, TUNNEL_WIDTH } from '../../data/scenes';
import { useExperience } from '../../store/experienceStore';

// One body + slightly overhanging lid, merged into one 24-triangle geometry.
function boxGeometry() {
  const body = new THREE.BoxGeometry(1.7, .64, 1.06);
  const lid = new THREE.BoxGeometry(1.75, .12, 1.14);
  // Left overhang .01; keep the right overhang at .04.
  lid.translate(.015, .36, 0);
  for (const [geometry, isLid] of [[body, false], [lid, true]] as const) {
    const uv = geometry.getAttribute('uv');
    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const colors = new Float32Array(positions.count * 3);
    for (let i = 0; i < positions.count; i++) {
      // Fixed broad light from above/front, with gentle occlusion near the base.
      const height = isLid ? 1 : THREE.MathUtils.clamp((positions.getY(i) + .32) / .64, 0, 1);
      const light = normals.getY(i) > .5 ? 1 : normals.getY(i) < -.5 ? .65
        : (.84 + .12 * height) * (normals.getX(i) < -.5 ? .9 : 1);
      colors.set([light, light, light], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    for (let face = 0; face < 6; face++) {
      const tile = isLid ? 2 : face === 4 || face === 5 ? 0 : 1;
      for (let vertex = 0; vertex < 4; vertex++) {
        const i = face * 4 + vertex;
        uv.setXY(i, (uv.getX(i) * .992 + .004 + tile % 2) / 2,
          (uv.getY(i) * .984 + .008 + (tile < 2 ? 1 : 0)) / 2);
      }
    }
  }
  const merged = mergeGeometries([body, lid], false)!;
  body.dispose(); lid.dispose();
  return merged;
}

function packaging(edition: CampaignEdition, index: number) {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
  const c = canvas.getContext('2d')!;
  for (let tile = 0; tile < 4; tile++) {
    c.save(); c.translate(tile % 2 * 512, Math.floor(tile / 2) * 256);
    c.fillStyle = tile === 2 ? edition.wall : tile === 1 ? edition.wall : edition.ink;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = tile === 0 ? edition.wall : edition.ink;
    c.font = '700 66px Antonio, sans-serif'; c.fillText('KAMPUS', 24, 88);
    c.font = '18px monospace'; c.fillText(tile === 2 ? 'IC26 / LIMITED DROP' : edition.name, 26, 123);
    // Era-specific graphic: checkerboard, orbital arcs, stripes, bolt, slash, pixels.
    c.save(); c.translate(335, 16); c.fillStyle = edition.accent; c.strokeStyle = edition.floor; c.lineWidth = 15;
    if (index === 0 || index === 5) {
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++)
        if ((x + y) % 2 === 0 || (index === 5 && x === y)) c.fillRect(x * 30, y * 30, 27, 27);
    } else if (index === 1 || index === 2) {
      [65, 95, 125].forEach((r, i) => { c.strokeStyle = [edition.floor, edition.accent, edition.canopy][i]; c.beginPath(); c.arc(140, 160, r, Math.PI, 2 * Math.PI); c.stroke(); });
    } else {
      c.beginPath(); c.moveTo(115, 0); c.lineTo(25, 95); c.lineTo(85, 95); c.lineTo(5, 170); c.lineTo(155, 65); c.lineTo(95, 65); c.closePath(); c.fill();
    }
    c.restore();
    if (tile === 0) {
      c.fillStyle = '#f5efdf'; c.fillRect(24, 153, 238, 83);
      c.strokeStyle = edition.wall; c.lineWidth = 1; c.strokeRect(24, 153, 238, 83);
      c.fillStyle = edition.wall; c.font = 'bold 15px monospace'; c.fillText(edition.name, 33, 173);
      c.font = '20px monospace'; c.fillText('US 8.5', 33, 200);
      c.font = '10px monospace'; c.fillText('IC26 / FIRST EDITION', 33, 222);
      for (let bar = 0; bar < 28; bar++) c.fillRect(177 + bar * 2.5, 183, bar % 3 === 0 ? 2 : 1, 38);
    }
    // Baked rim seam and finger notch: no extra geometry or transparent layers.
    if (tile === 2) {
      c.fillStyle = '#111820'; c.beginPath(); c.arc(256, 0, 22, 0, Math.PI); c.fill();
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 244, 512, 12);
    }
    // Print grain baked once into the existing atlas: no extra texture sampling.
    c.save(); c.beginPath(); c.rect(0, 0, 512, 256); c.clip();
    let seed = 1777 + index * 101 + tile * 37;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let fleck = 0; fleck < 12500; fleck++) {
      c.fillStyle = fleck % 2 ? 'rgba(18,15,12,.045)' : 'rgba(255,247,225,.065)';
      c.fillRect(random() * 512, random() * 256, 1, 1 + random());
    }
    // Soft contact seam under the lid and shaded bottom fold.
    const shade = c.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, 'rgba(15,13,11,.28)');
    shade.addColorStop(.045, 'rgba(15,13,11,.08)');
    shade.addColorStop(.13, 'rgba(15,13,11,0)');
    shade.addColorStop(.82, 'rgba(15,13,11,0)');
    shade.addColorStop(1, 'rgba(15,13,11,.13)');
    c.fillStyle = shade; c.fillRect(0, 0, 512, 256);
    c.strokeStyle = 'rgba(255,242,214,.28)'; c.lineWidth = 2; c.strokeRect(2, 2, 508, 252);
    c.strokeStyle = 'rgba(31,20,13,.15)'; c.lineWidth = 1; c.strokeRect(5, 5, 502, 246);
    // Sparse paper fibers on folds, kept subtle enough to preserve the graphics.
    c.fillStyle = 'rgba(238,219,180,.24)';
    for (let fiber = 0; fiber < 100; fiber++) {
      const x = random() * 512, y = fiber % 2 ? 2 + random() * 3 : 250 + random() * 3;
      c.fillRect(x, y, 1 + random() * 5, .7);
    }
    c.restore();
    c.restore();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// The nearest column stays at two boxes to keep the LEFT indicator readable.
const placements = [
  [-1.8, 0, 0, -.025], [0, 0, .02, .015], [1.8, 0, -.01, -.02],
  [-1.75, .74, 0, .025], [.06, .74, -.02, -.035],
  [.12, 1.48, -.015, .025], [1.85, .74, .01, -.035],
];
function Stack({index, geometry}: {index: number; geometry: THREE.BufferGeometry}) {
  const [hovered,setHovered]=useState(false);
  const {canExplore,campaignPhotoOpen,inspectedObjectId,cameraStateRef,activeSegmentIndex}=useExperience();
  const {gl}=useThree();const {activity}=useRenderPolicy();
  const interactive=canExplore&&!campaignPhotoOpen&&!inspectedObjectId&&activeSegmentIndex===index&&arcade.get().index===null;
  const activate=()=>{if(interactive)arcade.open(index,cameraStateRef.current);};
  const texture = useMemo(() => packaging(CAMPAIGN_EDITIONS[index], index), [index]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({map: texture, roughness: .92, metalness: 0, vertexColors: true}), [texture]);
  const mesh = useMemo(() => {
    // Reuse the same instanced draw and atlas for a second pile on the opposite wall.
    // Coordinates are relative to the left pile's rotated/scaled group.
    const rightWall = (TUNNEL_WIDTH - 1.22) / .82;
    const rightDepth = (21 - 12.87) / .82;
    const boxes = [...placements,
      [rightDepth - .9, 0, rightWall, Math.PI + .025],
      [rightDepth + .9, 0, rightWall, Math.PI - .02],
      [rightDepth + .94, .74, rightWall, Math.PI + .015],
    ];
    const instances = new THREE.InstancedMesh(geometry, material, boxes.length);
    const transform = new THREE.Object3D();
    boxes.forEach(([x, y, z, rotation], i) => {
      transform.position.set(x, y, z); transform.rotation.set(0, rotation, 0); transform.updateMatrix();
      instances.setMatrixAt(i, transform.matrix);
      // Lower boxes sit in slightly more ambient shade; top boxes catch more light.
      const shade = y === 0 ? .91 : y < 1 ? .96 : 1;
      instances.setColorAt(i, new THREE.Color(shade, shade, shade));
    });
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
    return instances;
  }, [geometry, material]);
  useEffect(()=>{placements.forEach(([,y],i)=>{const shade=(y===0?.91:y<1?.96:1)*(hovered?1.15:1);mesh.setColorAt(i,new THREE.Color(shade,shade,shade));});if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;activity.wake();},[mesh,hovered,activity]);
  useEffect(()=>()=>{gl.domElement.style.cursor='';},[gl]);
  const over=(event:ThreeEvent<PointerEvent>)=>{const left=interactive&&(event.instanceId??99)<placements.length;setHovered(left);gl.domElement.style.cursor=left?'pointer':'';};
  useEffect(() => () => { mesh.dispose(); material.dispose(); texture.dispose(); }, [mesh, material, texture]);
  return <group position={[-TUNNEL_WIDTH / 2 + .61, -TUNNEL_HEIGHT / 2 + .32 * .82, COLLECTION_NAV[index].cameraZ - 12.87]} scale={.82} rotation={[0, Math.PI / 2, 0]}>
    {/* R3F never auto-disposes primitives. Do not set dispose=null: it overwrites mesh.dispose. */}
    <primitive object={mesh} onPointerOver={over} onPointerMove={over} onPointerOut={()=>{setHovered(false);gl.domElement.style.cursor='';}} onClick={(event:ThreeEvent<MouseEvent>)=>{if(interactive&&(event.instanceId??99)<placements.length&&event.delta<6){event.stopPropagation();setHovered(false);gl.domElement.style.cursor='';activate();}}}/>
    {interactive&&<InteractionMarker action="PLAY GAME" name={CAMPAIGN_EDITIONS[index].name} position={[0,1.15,.85]} hovered={hovered} onActivate={activate}/>}
  </group>;
}

/** Static, instanced packaging. Only current/adjacent sections keep textures in GPU memory. */
export function ShoeboxStacks() {
  const {cameraStateRef} = useExperience();
  const index = getSegmentAtZ(cameraStateRef.current.currentZ).index;
  const geometry = useMemo(boxGeometry, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <>{COLLECTION_NAV.filter(section => Math.abs(section.index - index) <= 1).map(section =>
    <Stack key={section.id} index={section.index} geometry={geometry} />)}</>;
}
