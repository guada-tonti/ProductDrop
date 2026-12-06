import React, { useEffect, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { suppressObjectDragClick } from '../../interaction/objectGesture';
import { useRenderPolicy } from '../../performance/RenderPolicy';
import { useExperience } from '../../store/experienceStore';

/**
 * Camera-aligned dimming veil drawn after the corridor and before the inspected product.
 * Lets the inspected 3D object remain razor-sharp and brightly lit while the tunnel fades back.
 */
export const InspectionBackdrop: React.FC = () => {
  const { activity } = useRenderPolicy();
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const opacityRef = useRef({ value: 0 });
  const { camera } = useThree();
  const { inspectedObjectId, closeInspection } = useExperience();

  const isInspecting = inspectedObjectId !== null;

  useEffect(() => {
    return activity.track(gsap.to(opacityRef.current, {
      value: isInspecting ? 0.84 : 0,
      duration: isInspecting ? 0.55 : 0.45,
      ease: 'power2.out',
      onUpdate: activity.wake,
    }));
  }, [isInspecting, activity]);

  useFrame(() => {
    if (!meshRef.current || !matRef.current) return;
    const opacity = opacityRef.current.value;
    meshRef.current.visible = opacity > 0.005;
    const distance = 0.2;
    const perspective = camera as THREE.PerspectiveCamera;
    const height = 2 * distance * Math.tan(THREE.MathUtils.degToRad(perspective.getEffectiveFOV()) / 2);
    meshRef.current.position.set(0, 0, -distance).applyQuaternion(camera.quaternion).add(camera.position);
    meshRef.current.quaternion.copy(camera.quaternion);
    meshRef.current.scale.set(height * perspective.aspect * 1.02, height * 1.02, 1);
    matRef.current.opacity = opacity;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInspecting || e.delta > 5 || suppressObjectDragClick()) return;
    e.stopPropagation();
    closeInspection();
  };

  return (
    <mesh ref={meshRef} renderOrder={1} frustumCulled={false} visible={false} onClick={handleClick}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        ref={matRef}
        color="#060E22"
        transparent={false}
        blending={THREE.CustomBlending}
        blendSrc={THREE.SrcAlphaFactor}
        blendDst={THREE.OneMinusSrcAlphaFactor}
        blendSrcAlpha={THREE.OneFactor}
        blendDstAlpha={THREE.OneMinusSrcAlphaFactor}
        depthTest={false}
        fog={false}
        toneMapped={false}
        opacity={0}
        depthWrite={false}
      />
    </mesh>
  );
};

