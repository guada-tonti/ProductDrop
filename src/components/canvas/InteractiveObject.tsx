import React, { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { useExperience } from '../../store/experienceStore';
import { TunnelObjectConfig } from '../../types/experience';
import { ObjectAssetRenderer } from './models/ObjectAssetRenderer';

interface InteractiveObjectProps {
  config: TunnelObjectConfig;
}

export const InteractiveObject: React.FC<InteractiveObjectProps> = ({ config }) => {
  const groupRef = useRef<THREE.Group>(null);
  const animRef = useRef({ progress: 0 });
  const hoverWeightRef = useRef(0);
  const isHoveredRef = useRef(false);
  const lastScreenPosRef = useRef({ x: -9999, y: -9999 });

  // Drag rotation state during inspection
  const dragStateRef = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
  });

  const { camera, size } = useThree();
  const {
    inspectedObjectId,
    inspectObject,
    setHoveredObject,
  } = useExperience();

  const isInspected = inspectedObjectId === config.id;
  const anyInspected = inspectedObjectId !== null;

  // Pre-allocated math objects to avoid GC churn inside useFrame
  const math = useMemo(
    () => ({
      homePos: new THREE.Vector3(),
      inspectPos: new THREE.Vector3(),
      homeQuat: new THREE.Quaternion(),
      homeEuler: new THREE.Euler(),
      inspectBaseQuat: new THREE.Quaternion(),
      inspectBaseEuler: new THREE.Euler(...config.inspectRotation),
      dragQuat: new THREE.Quaternion(),
      dragEuler: new THREE.Euler(0, 0, 0, 'YXZ'),
      inspectQuat: new THREE.Quaternion(),
      projVec: new THREE.Vector3(),
    }),
    [config.inspectRotation]
  );

  // Animate fly-to-center / return-to-tunnel transition with GSAP
  useEffect(() => {
    gsap.killTweensOf(animRef.current);
    if (isInspected) {
      dragStateRef.current.targetYaw = 0;
      dragStateRef.current.targetPitch = 0;
      gsap.to(animRef.current, {
        progress: 1,
        duration: 0.78,
        ease: 'power3.out',
      });
    } else {
      dragStateRef.current.isDragging = false;
      dragStateRef.current.targetYaw = 0;
      dragStateRef.current.targetPitch = 0;
      gsap.to(animRef.current, {
        progress: 0,
        duration: 0.68,
        ease: 'power3.inOut',
      });
    }
  }, [isInspected]);

  // Global pointer drag listeners for rotating the inspected 3D object
  useEffect(() => {
    if (!isInspected) return;

    const onPointerDown = (e: PointerEvent) => {
      // Ignore clicks on the UI card
      if ((e.target as HTMLElement)?.closest('.inspect-card')) return;
      dragStateRef.current.isDragging = true;
      dragStateRef.current.lastX = e.clientX;
      dragStateRef.current.lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragStateRef.current.isDragging) return;
      const dx = e.clientX - dragStateRef.current.lastX;
      const dy = e.clientY - dragStateRef.current.lastY;
      dragStateRef.current.lastX = e.clientX;
      dragStateRef.current.lastY = e.clientY;
      dragStateRef.current.targetYaw += dx * 0.011;
      dragStateRef.current.targetPitch = Math.max(
        -0.75,
        Math.min(0.75, dragStateRef.current.targetPitch + dy * 0.008)
      );
    };

    const onPointerUp = () => {
      dragStateRef.current.isDragging = false;
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [isInspected]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (anyInspected) return;
    e.stopPropagation();
    isHoveredRef.current = true;
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isHoveredRef.current = false;
    lastScreenPosRef.current = { x: -9999, y: -9999 };
    document.body.style.cursor = 'auto';
    setHoveredObject(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (anyInspected) return;
    e.stopPropagation();
    isHoveredRef.current = false;
    document.body.style.cursor = 'auto';
    inspectObject(config.id);
  };

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(rawDelta, 0.05);
    const t = animRef.current.progress;
    const elapsed = state.clock.elapsedTime;

    // Smooth hover state weight
    const targetHover = isHoveredRef.current && !anyInspected ? 1 : 0;
    hoverWeightRef.current = THREE.MathUtils.damp(hoverWeightRef.current, targetHover, 9, dt);
    const hw = hoverWeightRef.current;

    // Subtle ambient float in tunnel (cabina stays grounded, guía T & PC have gentle life)
    const floatAmp = config.assetKind === 'cabina-telefonica' ? 0.015 : 0.055;
    const ambientBob = Math.sin(elapsed * 1.4 + config.position[2]) * floatAmp * (1 - t);
    const ambientRot = Math.sin(elapsed * 0.9 + config.position[0]) * 0.04 * (1 - t);

    math.homePos.set(
      config.position[0],
      config.position[1] + ambientBob + hw * 0.06,
      config.position[2]
    );
    math.homeEuler.set(
      config.rotation[0],
      config.rotation[1] + ambientRot + hw * 0.16,
      config.rotation[2]
    );
    math.homeQuat.setFromEuler(math.homeEuler);

    // Inspection target position directly in front of camera
    const isMobile = size.width <= 900;
    const offset = isMobile
      ? [0, 0.42, 0]
      : config.inspectOffset ?? [-0.6, 0, 0];

    math.inspectPos.set(
      camera.position.x + offset[0],
      camera.position.y + offset[1],
      camera.position.z - config.inspectDistance + offset[2]
    );

    // Smooth drag rotation
    const ds = dragStateRef.current;
    ds.currentYaw = THREE.MathUtils.damp(ds.currentYaw, ds.targetYaw, 10, dt);
    ds.currentPitch = THREE.MathUtils.damp(ds.currentPitch, ds.targetPitch, 10, dt);

    math.inspectBaseQuat.setFromEuler(math.inspectBaseEuler);
    math.dragEuler.set(ds.currentPitch, ds.currentYaw, 0, 'YXZ');
    math.dragQuat.setFromEuler(math.dragEuler);
    math.inspectQuat.copy(math.dragQuat).multiply(math.inspectBaseQuat);

    // Blend position, orientation, and scale smoothly
    group.position.lerpVectors(math.homePos, math.inspectPos, t);
    group.quaternion.slerpQuaternions(math.homeQuat, math.inspectQuat, t);

    const homeScale = config.scale * (1 + hw * 0.065);
    const finalScale = THREE.MathUtils.lerp(homeScale, config.inspectScale, t);
    group.scale.setScalar(finalScale);

    // Update floating hover label coordinates while hovered (throttled to >=2px delta)
    if (isHoveredRef.current && !anyInspected) {
      math.projVec.copy(group.position);
      math.projVec.y += config.assetKind === 'cabina-telefonica' ? 1.35 : 0.95;
      math.projVec.project(camera);
      const sx = Math.round((math.projVec.x * 0.5 + 0.5) * size.width);
      const sy = Math.round((-math.projVec.y * 0.5 + 0.5) * size.height);
      if (
        Math.abs(sx - lastScreenPosRef.current.x) >= 2 ||
        Math.abs(sy - lastScreenPosRef.current.y) >= 2
      ) {
        lastScreenPosRef.current = { x: sx, y: sy };
        setHoveredObject({
          id: config.id,
          label: config.shortTag,
          screenX: sx,
          screenY: sy,
        });
      }
    }
  });

  return (
    <group
      ref={groupRef}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <ObjectAssetRenderer config={config} />

      {/* Subtle architectural floor shadow / marker disc beneath floating items */}
      {!isInspected && config.assetKind === 'guia-t' && (
        <mesh position={[0, -1.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.58, 32]} />
          <meshBasicMaterial color="#F2B705" transparent opacity={0.42} />
        </mesh>
      )}
    </group>
  );
};
