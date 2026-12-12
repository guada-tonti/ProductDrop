import {MODEL_LAB,applyLabGesture,labElapsed,lab} from '../../model-lab/state';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { DragRotation } from '../../interaction/DragRotation';
import { objectGesture, suppressObjectDragClick } from '../../interaction/objectGesture';
import { useRenderPolicy } from '../../performance/RenderPolicy';
import { useExperience } from '../../store/experienceStore';
import { getSegmentAtZ, TUNNEL_HEIGHT } from '../../data/scenes';
import { TunnelObjectConfig } from '../../types/experience';
import { OvalShadowMotion, useOvalShadowTexture } from './OvalProductShadow';
import { ProductImage } from './models/ProductImage';
import { InteractionMarker } from './InteractionMarker';
import { ObjectAssetRenderer } from './models/ObjectAssetRenderer';

interface InteractiveObjectProps {
  config: TunnelObjectConfig;
}

export const InteractiveObject: React.FC<InteractiveObjectProps> = ({ config }) => {
  const { activity } = useRenderPolicy();
  const groupRef = useRef<THREE.Group>(null);
  const floorShadowMeshRef = useRef<THREE.Mesh>(null);
  const floorShadowRef = useRef<THREE.MeshBasicMaterial>(null);
  const shadowTexture = useOvalShadowTexture();
  const shadowMotion = useMemo(() => new OvalShadowMotion(), []);
  const animRef = useRef({ progress: 0 });
  const hoverWeightRef = useRef(0);
  const isHoveredRef = useRef(false);
  const [markerHovered,setMarkerHovered] = useState(false);
  const [markerDragging,setMarkerDragging] = useState(false);

  const dragStateRef = useRef(new DragRotation());
  const { camera, size, gl } = useThree();
  const {
    canExplore, campaignPhotoOpen, threeDEnabled,
    inspectedObjectId,
    inspectObject,
    setHoveredObject,
    cameraStateRef,
  } = useExperience();

  useEffect(() => {
    if (!canExplore || campaignPhotoOpen) { dragStateRef.current.stopMotion(); isHoveredRef.current = false; hoverWeightRef.current = 0; setMarkerHovered(false); setMarkerDragging(false); }
  }, [canExplore, campaignPhotoOpen]);

  // A single product wrapper switches only its asset, preserving interaction state.
  const imageAsset = Boolean(config.imageUrl) && !(threeDEnabled && config.modelUrl);
  const isInspected = inspectedObjectId === config.id;
  const anyInspected = inspectedObjectId !== null;

  // Pre-allocated math objects to avoid GC churn inside useFrame
  const math = useMemo(
    () => ({
      homePos: new THREE.Vector3(),
      inspectPos: new THREE.Vector3(),
      viewDirection: new THREE.Vector3(),
      viewToProduct: new THREE.Vector3(),
      inspectionSizing: {scale: config.scale, depth: config.inspectDistance},
      homeQuat: new THREE.Quaternion(),
      homeEuler: new THREE.Euler(),
      inspectBaseQuat: new THREE.Quaternion(),
      capturedBase: new THREE.Quaternion().setFromEuler(new THREE.Euler(...config.rotation)),
      inverseDrag: new THREE.Quaternion(),
      baseQuat: new THREE.Quaternion(),
      dragQuat: new THREE.Quaternion(),
      dragEuler: new THREE.Euler(0, 0, 0, 'YXZ'),
      frustum: new THREE.Frustum(),
      viewProjection: new THREE.Matrix4(),
      bounds: new THREE.Sphere(new THREE.Vector3(), 2),
    }),
    [config.rotation]
  );

  // Animate fly-to-center / return-to-tunnel transition with GSAP
  useEffect(() => {
    // Capture the currently displayed orientation, including its small ambient tilt.
    // Both modes share the same user rotation; entering detail never resets it.
    if (isInspected && groupRef.current) {
      camera.getWorldDirection(math.viewDirection);
      math.inspectionSizing.scale = groupRef.current.scale.x;
      math.inspectionSizing.depth = Math.max(0.01, math.viewToProduct.copy(groupRef.current.position).sub(camera.position).dot(math.viewDirection));
      const ds = dragStateRef.current;
      ds.stopMotion();
      math.dragEuler.set(ds.currentPitch, ds.currentYaw, 0, 'YXZ');
      math.inverseDrag.setFromEuler(math.dragEuler).invert();
      math.capturedBase.copy(math.inverseDrag).multiply(groupRef.current.quaternion);
    }
    isHoveredRef.current = false;
    setMarkerHovered(false);
    return activity.track(gsap.to(animRef.current, {
      progress: isInspected ? 1 : 0,
      duration: isInspected ? 0.78 : 0.68,
      ease: isInspected ? 'power3.out' : 'power3.inOut',
      onUpdate: activity.wake,
    }));
  }, [isInspected, activity, math, camera]);

  const setCursor = (cursor: string) => { gl.domElement.style.cursor = cursor; };

  const beginDrag = (event: PointerEvent) => {
    if (!canExplore || (!isInspected && getSegmentAtZ(cameraStateRef.current.currentZ).id !== config.segmentId)) return;
    if (!event.isPrimary || event.button !== 0 || objectGesture.owner !== null) return;
    if (!canExplore || (anyInspected && !isInspected)) return;
    const ds = dragStateRef.current;
    if (!ds.begin(event.pointerId,event.clientX,event.clientY,event.timeStamp)) return;
    setMarkerDragging(true); setMarkerHovered(false);
    objectGesture.owner = config.id;
    objectGesture.pointerId = event.pointerId;
    objectGesture.suppressClickUntil = 0;
    // Stop pending scroll travel so the product stays under the finger/mouse.
    cameraStateRef.current.targetZ = cameraStateRef.current.currentZ;
    setHoveredObject(null);
    setCursor('grabbing');
    try { gl.domElement.setPointerCapture(event.pointerId); } catch { /* Detached/cancelled pointer. */ }
    activity.wake();
  };

  useEffect(() => {
    const finish = (id: number, time: number, cancelled: boolean) => {
      const ds = dragStateRef.current;
      if (ds.pointerId !== id) return;
      const dragged = ds.end(id,time,cancelled);
      if (dragged || cancelled) objectGesture.suppressClickUntil = performance.now()+1000;
      if (cancelled) ds.stopMotion();
      objectGesture.owner=null;objectGesture.pointerId=null;
      setMarkerDragging(false); setMarkerHovered(isHoveredRef.current&&!cancelled);
      try { if(gl.domElement.hasPointerCapture(id))gl.domElement.releasePointerCapture(id); } catch { /* Capture already released. */ }
      setCursor(isInspected || isHoveredRef.current ? 'grab' : '');
      activity.wake();
    };
    // A single native pointer stream also continues outside the product silhouette.
    const move = (event: PointerEvent) => {
      if (dragStateRef.current.move(event.pointerId,event.clientX,event.clientY,event.timeStamp)) {
        setHoveredObject(null);activity.wake();
      }
    };
    const up = (event: PointerEvent) => {
      const ds=dragStateRef.current;
      // Classify the final displacement even if the browser coalesced move events.
      if(ds.pointerId===event.pointerId)ds.move(event.pointerId,event.clientX,event.clientY,event.timeStamp);
      finish(event.pointerId,event.timeStamp,false);
    };
    const cancel = () => { const id=dragStateRef.current.pointerId;if(id!==null)finish(id,performance.now(),true); };
    const pointerCancel = (event: PointerEvent) => { if(dragStateRef.current.pointerId===event.pointerId)cancel(); };
    const visibility = () => { if(document.hidden)cancel(); };
    const touchMove = (event: TouchEvent) => { if(objectGesture.owner===config.id)event.preventDefault(); };
    const inspectDown = (event: PointerEvent) => {
      if(isInspected && event.target===gl.domElement && dragStateRef.current.pointerId===null)beginDrag(event);
    };
    window.addEventListener('pointerdown',inspectDown);
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',pointerCancel);
    window.addEventListener('blur',cancel);
    window.addEventListener('touchmove',touchMove,{passive:false});
    gl.domElement.addEventListener('lostpointercapture',pointerCancel);
    document.addEventListener('visibilitychange',visibility);
    return () => {
      cancel();
      window.removeEventListener('pointerdown',inspectDown);
      window.removeEventListener('pointermove',move);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',pointerCancel);
      window.removeEventListener('blur',cancel);
      window.removeEventListener('touchmove',touchMove);
      gl.domElement.removeEventListener('lostpointercapture',pointerCancel);
      document.removeEventListener('visibilitychange',visibility);
      setCursor('');
    };
  }, [canExplore, isInspected, anyInspected, config.id, gl, activity, setHoveredObject, cameraStateRef]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!canExplore || (anyInspected && !isInspected) || (!isInspected && getSegmentAtZ(cameraStateRef.current.currentZ).id !== config.segmentId)) return;
    e.stopPropagation();
    isHoveredRef.current=true;
    setMarkerHovered(true);
    setCursor(dragStateRef.current.pointerId===null?'grab':'grabbing');
    activity.wake();
  };
  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isHoveredRef.current=false;
    setMarkerHovered(false);
    if(dragStateRef.current.pointerId===null)setCursor(isInspected?'grab':'');
    setHoveredObject(null);activity.wake();
  };
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if(!canExplore || getSegmentAtZ(cameraStateRef.current.currentZ).id !== config.segmentId || anyInspected || dragStateRef.current.dragged || suppressObjectDragClick())return;
    isHoveredRef.current=false;
    setCursor('grab');
    inspectObject(config.id);
  };

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group || campaignPhotoOpen) return;

    const dt = Math.min(rawDelta, 0.05);
    const t = animRef.current.progress;
    const fixedLabPose=MODEL_LAB&&lab.get().freezePose;
    const elapsed = fixedLabPose ? 0 : MODEL_LAB&&lab.get().running ? labElapsed() : state.clock.elapsedTime;
    if(MODEL_LAB&&config.id==='retro-space-sneaker'&&applyLabGesture(dragStateRef.current))activity.continue();

    // Smooth hover state weight
    const targetHover = isHoveredRef.current && !anyInspected ? 1 : 0;
    hoverWeightRef.current = THREE.MathUtils.damp(hoverWeightRef.current, targetHover, 9, dt);
    const hw = hoverWeightRef.current;
    // Float remains animated in exploration; settled inspection can sleep completely.
    const dsMotion = dragStateRef.current;
    const rotationMoving = dsMotion.update(dt);
    if (rotationMoving || Math.abs(hoverWeightRef.current-targetHover)>0.00001) activity.continue();


    // Weightless motion for the floating sneaker.
    const floatAmp = canExplore && !campaignPhotoOpen ? 0.16 / 3 : 0;
    const ambientBob = Math.sin(elapsed * 1.4 + config.position[2]) * floatAmp * (1 - t);
    const ambientRot = (canExplore && !campaignPhotoOpen ? 1 : 0) * Math.sin(elapsed * 0.9 + config.position[0]) * 0.04 * (1 - t);

    math.homePos.set(
      config.position[0],
      config.position[1] + ambientBob + hw * 0.06,
      config.position[2]
    );
    math.homeEuler.set(
      imageAsset ? 0 : config.rotation[0],
      (imageAsset ? 0 : config.rotation[1]) + ambientRot + hw * 0.16,
      imageAsset ? 0 : config.rotation[2]
    );
    math.homeQuat.setFromEuler(math.homeEuler);

    // Inspection target position directly in front of camera
    const isMobile = size.width <= 900;
    const offset = isMobile
      ? [0, 0.95, 0]
      : config.inspectOffset ?? [-0.6, 0, 0];

    math.inspectPos.set(
      camera.position.x + offset[0],
      camera.position.y + offset[1],
      camera.position.z - config.inspectDistance + offset[2]
    );

    // Smooth drag rotation
    const ds = dragStateRef.current;
    math.inspectBaseQuat.copy(math.capturedBase);
    math.dragEuler.set(ds.currentPitch, ds.currentYaw, 0, 'YXZ');
    math.dragQuat.setFromEuler(math.dragEuler);
    math.baseQuat.slerpQuaternions(math.homeQuat,math.inspectBaseQuat,t);

    // Blend position, orientation, and scale smoothly
    group.position.lerpVectors(math.homePos, math.inspectPos, t);
    group.quaternion.copy(math.dragQuat).multiply(math.baseQuat);

    // Hover keeps the launch presentation size, so clicking does not capture an enlarged shoe.
    const homeScale = config.scale;
    camera.getWorldDirection(math.viewDirection);
    const displayedDepth = Math.max(0.01, math.viewToProduct.copy(group.position).sub(camera.position).dot(math.viewDirection));
    const preservedScale = math.inspectionSizing.scale * displayedDepth / math.inspectionSizing.depth;
    // Preserve angular size throughout approach; no fixed inspection-size jump.
    // Return directly between the two endpoint scales. Recomputing the detail
    // scale from the increasing return depth caused a temporary size bulge.
    const detailDepth = Math.max(0.01, math.viewToProduct.copy(math.inspectPos).sub(camera.position).dot(math.viewDirection));
    const detailScale = math.inspectionSizing.scale * detailDepth / math.inspectionSizing.depth;
    const finalScale = isInspected ? preservedScale : THREE.MathUtils.lerp(homeScale, detailScale, t);
    group.scale.setScalar(finalScale);

    // An off-screen floating product must not keep a stationary corridor awake.
    // Conservative bounds avoid stopping animation at the screen edges.
    math.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    math.frustum.setFromProjectionMatrix(math.viewProjection);
    math.bounds.center.copy(group.position);
    math.bounds.radius = 2 * finalScale;
    const productVisible = math.frustum.intersectsSphere(math.bounds);
    if (canExplore && !campaignPhotoOpen && !anyInspected && t < 1 && productVisible && !fixedLabPose) activity.continue();
    // The oval stays on the floor; only its inexpensive pose/opacity changes.
    // No model traversal, rasterization, texture upload, or shadow rendering passes.
    const shadowVisible = !imageAsset && canExplore && productVisible && t < 0.995;
    if (floorShadowMeshRef.current) {
      const shadow = floorShadowMeshRef.current;
      shadow.visible = shadowVisible;
      if (shadowVisible) {
        shadowMotion.update(group.quaternion, math.homePos.y - config.position[1], homeScale, dt);
        shadow.position.set(config.position[0] + 0.35, -TUNNEL_HEIGHT / 2 + 0.006, config.position[2] - 0.3);
        shadow.rotation.set(-Math.PI / 2, 0, shadowMotion.angle);
        shadow.scale.set(shadowMotion.length, shadowMotion.width, 1);
      }
    }
    if (floorShadowRef.current) floorShadowRef.current.opacity = shadowMotion.opacity * (1 - t);





  });

  return (
    <>
    <mesh
      ref={floorShadowMeshRef}
      position={[config.position[0], -TUNNEL_HEIGHT / 2 + 0.006, config.position[2]]}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={() => {}}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial ref={floorShadowRef} map={shadowTexture} transparent opacity={0.3} depthWrite={false} toneMapped={false} />
    </mesh>
    <group
      name={`product-${config.id}`}
      ref={groupRef}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={e=>{e.stopPropagation();beginDrag(e.nativeEvent);}}
      onClick={handleClick}
    >
      {imageAsset && config.imageUrl ? <ProductImage url={config.imageUrl} inspected={isInspected} /> : <ObjectAssetRenderer config={config} />}
      {canExplore && !campaignPhotoOpen && !anyInspected && !markerDragging && getSegmentAtZ(cameraStateRef.current.currentZ).id===config.segmentId &&
        <InteractionMarker action="VIEW DETAIL" name={config.name} position={[0,-.75,.12]} hovered={markerHovered}
          onActivate={()=>{if(getSegmentAtZ(cameraStateRef.current.currentZ).id===config.segmentId)inspectObject(config.id);}}/>}


    </group>
    </>
  );
};
