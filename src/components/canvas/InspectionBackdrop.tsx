import React, { useEffect, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { suppressObjectDragClick } from '../../interaction/objectGesture';
import { useRenderPolicy } from '../../performance/RenderPolicy';
import { useExperience } from '../../store/experienceStore';

/**
 * 3D dimming veil positioned behind the inspected object and in front of the tunnel.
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
    meshRef.current.position.set(camera.position.x, camera.position.y, camera.position.z - 5.4);
    matRef.current.opacity = opacity;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInspecting || e.delta > 5 || suppressObjectDragClick()) return;
    e.stopPropagation();
    closeInspection();
  };

  return (
    <mesh ref={meshRef} visible={false} onClick={handleClick}>
      <planeGeometry args={[28, 18]} />
      <meshBasicMaterial
        ref={matRef}
        color="#060E22"
        transparent
        opacity={0}
        depthWrite={false}
      />
    </mesh>
  );
};

