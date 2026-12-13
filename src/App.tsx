import {TunnelRadioProvider} from './audio/tunnel/TunnelRadioBridge';
import {ArcadeDiagnostics} from './arcade/diagnostics';
import {ArcadeGate} from './arcade/ArcadeGate';
import {useArcade} from './arcade/store';
import {preloadEntryImages} from './utils/preloadEntryImages';
import React, { useEffect, useState, useMemo, lazy, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { RenderPolicyProvider, RenderScheduler, RenderComparisonControls } from './performance/RenderPolicy';
import * as THREE from 'three';
import { ExperienceScene } from './components/canvas/ExperienceScene';
import { LaunchShutter } from './components/ui/LaunchShutter';
import { teaserCamera } from './data/launch';
import { CampaignPhotoGallery } from './components/ui/CampaignPhotoGallery';
import { ExperienceOverlay } from './components/ui/ExperienceOverlay';
import { ExperienceProvider, useExperience } from './store/experienceStore';

const ModelLabPanel=import.meta.env.DEV?lazy(()=>import('./model-lab/ModelLabPanel')):null;
const CanvasViewport: React.FC = () => {
  const { inspectedObjectId, canExplore } = useExperience();
  const arcadeOpen=useArcade().index!==null;
  const isInspecting = inspectedObjectId !== null;
  // Keep camera options stable when arcade/inert state changes.
  const cameraOptions = useMemo(() => ({ fov: 58, near: 0.1, far: 160, position: teaserCamera(window.innerWidth) }), []);

  return (
    <div className={`canvas-layer ${isInspecting ? 'is-inspecting' : ''}`} style={{pointerEvents: canExplore&&!arcadeOpen ? 'auto' : 'none'}} aria-hidden={!canExplore||arcadeOpen} {...(arcadeOpen?{inert:''}:{})}>
      <Canvas
        style={{ touchAction: 'none' }}
        frameloop="never"
        shadows={false}
        dpr={[1, 2]}
        camera={cameraOptions}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <ExperienceScene />
        <RenderScheduler />
      </Canvas>
    </div>
  );
};

export const App: React.FC = () => {
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let active = true;
    preloadEntryImages();
    const loadFonts = async () => {
      try {
        await Promise.all([
          document.fonts.load('400 42px "Kampus Permanent Marker"'),
          document.fonts.load('400 42px "Kampus JR Hand"'),
          document.fonts.load('400 42px "Kampus Rock Salt"'),
          document.fonts.load('400 120px "Anton"'),
          document.fonts.load('400 120px "Antonio"'),
          document.fonts.load('400 20px "Kampus DIN"'),
          document.fonts.load('500 14px "Kampus DIN"'),
          document.fonts.load('400 120px "Bowlby One SC"'),
          document.fonts.load('600 32px "Space Grotesk"'),
          document.fonts.load('600 28px "IBM Plex Mono"'),
        ]);
        await document.fonts.ready;
      } catch {
        // Proceed smoothly even if font API rejects in restricted environments
      }
      if (active) setFontsReady(true);
    };
    loadFonts();
    return () => {
      active = false;
    };
  }, []);

  return (
    <RenderPolicyProvider>
    <ExperienceProvider>
    <TunnelRadioProvider>
      <main className="experience-root">
        {fontsReady ? (
          <>
            <CanvasViewport />
            <LaunchShutter />
            <ExperienceOverlay />
            <CampaignPhotoGallery />
            <ArcadeGate />
            <ArcadeDiagnostics/>
            <RenderComparisonControls />
            {ModelLabPanel&&new URLSearchParams(location.search).get('modelLab')==='1'&&<Suspense fallback={null}><ModelLabPanel/></Suspense>}
          </>
        ) : (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              background: '#0B1E46',
              color: '#F3EDE0',
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: '12px',
              letterSpacing: '0.16em',
            }}
          >
            CARGANDO IC26 DROP...
          </div>
        )}
      </main>
    </TunnelRadioProvider>
    </ExperienceProvider>
    </RenderPolicyProvider>
  );
};

export default App;

