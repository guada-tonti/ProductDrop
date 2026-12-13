import {TunnelRadioPosition} from '../../audio/tunnel/TunnelRadioBridge';
import {ArcadeEntryPoints} from './ArcadeEntryPoints';
import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useRenderPolicy } from '../../performance/RenderPolicy';
import { TUNNEL_OBJECTS } from '../../data/scenes';
import { useExperience } from '../../store/experienceStore';
import { ProductStudioEnvironment } from './ProductStudioEnvironment';
import { CameraRig } from './CameraRig';
import { InspectionBackdrop } from './InspectionBackdrop';
import { InteractiveObject } from './InteractiveObject';
import { CruiserCampaignPoster } from './CruiserCampaignPoster';
import { CollectionProducts } from './CollectionProducts';
import { ShoeboxStacks } from './ShoeboxStacks';
import { TunnelCorridor } from './TunnelCorridor';

const TravelingLightRig: React.FC = () => {
  const { activity } = useRenderPolicy();
  const keyLightRef = useRef<THREE.PointLight>(null);
  const fillLightRef = useRef<THREE.PointLight>(null);
  const inspectLightRef = useRef<THREE.DirectionalLight>(null);
  const { camera } = useThree();
  const { inspectedObjectId } = useExperience();

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const cz = camera.position.z;

    if (keyLightRef.current) {
      keyLightRef.current.position.set(0, 1.8, cz - 6.5);
    }
    if (fillLightRef.current) {
      fillLightRef.current.position.set(0, -1.5, cz - 14);
    }
    if (inspectLightRef.current) {
      const targetIntensity = inspectedObjectId ? 1.55 : 0.35;
      if (Math.abs(inspectLightRef.current.intensity-targetIntensity)>0.00001) activity.continue();
      inspectLightRef.current.intensity = THREE.MathUtils.damp(
        inspectLightRef.current.intensity,
        targetIntensity,
        7,
        dt
      );
      inspectLightRef.current.position.set(camera.position.x + 2.5, camera.position.y + 3, cz + 2);
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} color="#fffaf2" />
      <hemisphereLight args={['#eef4ff', '#162447', 0.55]} />
      <pointLight ref={keyLightRef} intensity={16} distance={34} decay={1.5} color="#fff9ed" />
      <pointLight ref={fillLightRef} intensity={11} distance={36} decay={1.5} color="#dce8ff" />
      <directionalLight ref={inspectLightRef} intensity={0.35} color="#ffffff" />
    </>
  );
};

export const ExperienceScene: React.FC = () => {
  return (
    <>
      <color attach="background" args={['#0B1E46']} />
      <fog attach="fog" args={['#0B1E46', 28, 72]} />

      <CameraRig />
      <TunnelRadioPosition />
      <TravelingLightRig />
      <ProductStudioEnvironment />

      <TunnelCorridor />
      <CollectionProducts />
      <ShoeboxStacks />
      <ArcadeEntryPoints />
      <CruiserCampaignPoster />

      {/* 3D Dimming plane between tunnel and inspected hero object */}
      <InspectionBackdrop />

      {/* Interactive 90s Buenos Aires Objects */}
      {TUNNEL_OBJECTS.map((obj) => (
        <InteractiveObject key={obj.id} config={obj} />
      ))}
    </>
  );
};

