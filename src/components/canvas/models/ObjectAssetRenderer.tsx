import React, { Suspense, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useRenderPolicy } from '../../../performance/RenderPolicy';
import { useExperience } from '../../../store/experienceStore';
import { TunnelObjectConfig } from '../../../types/experience';

export const SNEAKER_MODEL_URL = `${import.meta.env.BASE_URL}models/retro-space-sneaker.glb`;
useGLTF.preload(SNEAKER_MODEL_URL);

const GltfAsset: React.FC<{ url: string; id: string }> = ({ url, id }) => {
  const { scene } = useGLTF(url);
  const { inspectedObjectId } = useExperience();
  const order = inspectedObjectId === id ? 2 : 0;
  const { activity } = useRenderPolicy();
  useEffect(() => { activity.wake(); }, [activity, scene]);
  const { model, scale, offset } = useMemo(() => {
    // Preserve the imported node transforms, geometry and original PBR materials.
    const model = scene.clone(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    return { model, scale: 2.8 / Math.max(size.x, size.y, size.z), offset: center.negate() };
  }, [scene]);
  useEffect(() => {
    // Node draw order only; keep the GLB geometry and original materials untouched.
    model.traverse(node => { node.renderOrder = order; });
    activity.wake();
  }, [model, order, activity]);
  return <group renderOrder={order} scale={scale}><group renderOrder={order} position={offset}><primitive object={model} dispose={null} /></group></group>;
};

export const ObjectAssetRenderer: React.FC<{ config: TunnelObjectConfig }> = ({ config }) => (
  <Suspense fallback={null}>
    <GltfAsset id={config.id} url={config.modelUrl ?? SNEAKER_MODEL_URL} />
  </Suspense>
);
