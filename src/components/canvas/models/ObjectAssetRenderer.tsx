import React, { Suspense } from 'react';
import { useGLTF } from '@react-three/drei';
import { TunnelObjectConfig } from '../../../types/experience';
import { CabinaTelefonicaModel } from './CabinaTelefonicaModel';
import { Computadora90sModel } from './Computadora90sModel';
import { GuiaTModel } from './GuiaTModel';

const GltfAsset: React.FC<{ url: string }> = ({ url }) => {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
};

const ProceduralAsset: React.FC<{ assetKind: TunnelObjectConfig['assetKind'] }> = ({
  assetKind,
}) => {
  switch (assetKind) {
    case 'guia-t':
      return <GuiaTModel />;
    case 'cabina-telefonica':
      return <CabinaTelefonicaModel />;
    case 'computadora-90s':
      return <Computadora90sModel />;
  }
};

interface ObjectAssetRendererProps {
  config: TunnelObjectConfig;
}

/**
 * Unified 3D asset loader: loads an external GLB/GLTF when `config.modelUrl` is set,
 * otherwise renders the corresponding procedural 90s Buenos Aires 3D model.
 */
export const ObjectAssetRenderer: React.FC<ObjectAssetRendererProps> = ({ config }) => {
  if (config.modelUrl) {
    return (
      <Suspense fallback={<ProceduralAsset assetKind={config.assetKind} />}>
        <GltfAsset url={config.modelUrl} />
      </Suspense>
    );
  }
  return <ProceduralAsset assetKind={config.assetKind} />;
};

