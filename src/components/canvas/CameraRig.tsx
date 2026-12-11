import {arcade} from '../../arcade/store';
import {MODEL_LAB,lab} from '../../model-lab/state';
import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LAUNCH_CONFIG, LAUNCH_ENTRY_Z, teaserCamera } from '../../data/launch';
import {useWall} from '../../interaction/signWall';
import { objectGesture } from '../../interaction/objectGesture';
import { useRenderPolicy } from '../../performance/RenderPolicy';
import { useExperience } from '../../store/experienceStore';

export const CameraRig: React.FC = () => {
  const { activity } = useRenderPolicy();
  const {open:wallOpen}=useWall();
  const { camera, size } = useThree();
  const {
    launchState, isTransitioning, canExplore, campaignPhotoOpen,
    cameraStateRef,
    inspectedObjectId,
    nudgeTargetZ,
    syncHudFromFrame,
    closeInspection,
  } = useExperience();

  const pointerNorm = useRef({ x: 0, y: 0 });
  const touchStartY = useRef<number | null>(null);

  const transition = useRef({start: 0, from: new THREE.Vector3(), rotation: new THREE.Euler(), opening: false});
  useEffect(() => {
    pointerNorm.current = {x: 0, y: 0}; touchStartY.current = null;
    transition.current = {start: performance.now(), from: camera.position.clone(), rotation: camera.rotation.clone(), opening: launchState === 'OPEN'};
    if (!canExplore && !isTransitioning) {
      camera.position.set(...teaserCamera(size.width)); camera.rotation.set(0, 0, 0);
    }
    activity.wake();
  }, [launchState, camera, size.width, activity]);

  // Responsive FOV adaptation (desktop full-screen first, mobile-ready)
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const aspect = size.width / Math.max(1, size.height);
      // Widen FOV slightly on narrower viewports so all 4 tunnel walls remain framed
      camera.fov = aspect < 1.1 ? 72 : aspect < 1.45 ? 64 : 58;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (arcade.get().index!==null || !canExplore || campaignPhotoOpen || wallOpen) return;
      e.preventDefault();
      if (inspectedObjectId !== null || objectGesture.owner !== null) return;
      // Scrolling down (positive deltaY) advances deeper (-Z) into the tunnel
      const deltaZ = -e.deltaY * 0.016;
      nudgeTargetZ(deltaZ);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (arcade.get().index!==null || !canExplore || campaignPhotoOpen || wallOpen || (e.target instanceof HTMLElement && (e.target.matches('input, textarea, select, button') || e.target.isContentEditable))) return;
      if (e.key === 'Escape' && inspectedObjectId !== null) {
        closeInspection();
        return;
      }
      if (inspectedObjectId !== null || objectGesture.owner !== null) return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        nudgeTargetZ(-3.2);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        nudgeTargetZ(3.2);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if(arcade.get().index!==null || !canExplore || campaignPhotoOpen || wallOpen || objectGesture.owner!==null)return;
      pointerNorm.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNorm.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest('.hud-rail')) {touchStartY.current=null;return;}
      if(arcade.get().index!==null || !canExplore || campaignPhotoOpen || wallOpen || objectGesture.owner!==null){touchStartY.current=null;return;}
      if (e.touches.length === 1) {
        touchStartY.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest('.hud-rail')) {touchStartY.current=null;return;}
      if(arcade.get().index!==null || !canExplore || campaignPhotoOpen || wallOpen || objectGesture.owner!==null){touchStartY.current=null;return;}
      if (inspectedObjectId !== null || touchStartY.current === null || e.touches.length !== 1) {
        return;
      }
      const currentY = e.touches[0].clientY;
      const dy = touchStartY.current - currentY;
      touchStartY.current = currentY;
      nudgeTargetZ(-dy * 0.045);
    };

    const handleTouchEnd = () => {
      touchStartY.current = null;
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [canExplore, campaignPhotoOpen, wallOpen, inspectedObjectId, nudgeTargetZ, closeInspection]);

  useFrame((_, rawDelta) => {
    if(arcade.get().index!==null||campaignPhotoOpen||wallOpen)return;
    // Continue the camera's landing after the shutter clears, on the existing frame driver.
    const opening = transition.current;
    if (opening.opening) {
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const t = reducedMotion ? 1 : Math.min(1, (performance.now() - opening.start) / 3270);
      const smooth = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);
      // Keep the initial retreat at 1.47s, then give the return 1.8s to settle.
      const turn = 1470 / 3270;
      const landing = (v: number) => 1 - Math.pow(1 - v, 5) * (1 + 5 * v);
      const overshootZ = LAUNCH_ENTRY_Z + 1.25;
      const z = t < turn
        ? THREE.MathUtils.lerp(opening.from.z, overshootZ, smooth(t / turn))
        : THREE.MathUtils.lerp(overshootZ, LAUNCH_ENTRY_Z, landing((t - turn) / (1 - turn)));
      const settle = smooth(t);
      camera.position.set(opening.from.x * (1 - settle), opening.from.y * (1 - settle), z);
      camera.rotation.set(opening.rotation.x * (1 - settle), opening.rotation.y * (1 - settle), 0);
      cameraStateRef.current.currentZ = z;
      cameraStateRef.current.velocityZ = 0;
      if (t < 1 && cameraStateRef.current.targetZ === LAUNCH_ENTRY_Z) {
        activity.continue();
        return;
      }
      opening.opening = false;
    }
    if (!canExplore) {
      const target = launchState === 'OPEN' ? [0, 0, LAUNCH_ENTRY_Z] : teaserCamera(size.width);
      if (isTransitioning) {
        const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : LAUNCH_CONFIG.shutterDurationMs;
        const t = Math.min(1, (performance.now() - transition.current.start) / duration);
        const ease = t * t * (3 - 2 * t);
        camera.position.set(...target as [number, number, number]).lerp(transition.current.from, 1 - ease);
        camera.rotation.set(transition.current.rotation.x * (1-ease), transition.current.rotation.y * (1-ease), 0);
        activity.continue();
      } else { camera.position.set(...teaserCamera(size.width)); camera.rotation.set(0, 0, 0); }
      return;
    }
    const dt = Math.min(rawDelta, 0.05);
    const state = cameraStateRef.current;

    // Frame-rate independent smooth damping along Z
    const prevZ = state.currentZ;
    state.currentZ = THREE.MathUtils.damp(state.currentZ, state.targetZ, 6.5, dt);
    if (Math.abs(state.currentZ - state.targetZ) < 0.00001) state.currentZ = state.targetZ;
    state.velocityZ = (state.currentZ - prevZ) / Math.max(dt, 0.0001);

    // Subtle spatial parallax tilt (disabled smoothly when inspecting an object)
    const isInspecting = inspectedObjectId !== null || (MODEL_LAB&&lab.get().running);
    const targetCamX = isInspecting ? 0 : pointerNorm.current.x * 0.24;
    const targetCamY = isInspecting ? 0 : pointerNorm.current.y * 0.16;
    const targetRotY = isInspecting ? 0 : -pointerNorm.current.x * 0.032;
    const targetRotX = isInspecting ? 0 : pointerNorm.current.y * 0.025;

    camera.position.z = state.currentZ;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 5.0, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 5.0, dt);
    camera.rotation.y = THREE.MathUtils.damp(camera.rotation.y, targetRotY, 5.0, dt);
    camera.rotation.x = THREE.MathUtils.damp(camera.rotation.x, targetRotX, 5.0, dt);

    const unsettled = Math.abs(state.currentZ-state.targetZ)>0.00001 ||
      Math.abs(camera.position.x-targetCamX)>0.00001 || Math.abs(camera.position.y-targetCamY)>0.00001 ||
      Math.abs(camera.rotation.y-targetRotY)>0.00001 || Math.abs(camera.rotation.x-targetRotX)>0.00001;
    if (unsettled) activity.continue();
    syncHudFromFrame(state.currentZ);
  });

  return null;
};

