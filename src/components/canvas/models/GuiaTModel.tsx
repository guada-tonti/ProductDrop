import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createGuiaTMapTexture } from '../../../utils/tunnelTextures';

export const GuiaTModel: React.FC = () => {
  const coverTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('/textures/guia-t-1999.jpg');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    return tex;
  }, []);

  const mapTex = useMemo(() => createGuiaTMapTexture(), []);

  // 3D spiral binding rings along the left edge (matching the real 1999 Guía "T" anillada)
  const spiralGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const turns = 26;
    const steps = 420;
    const height = 1.52;
    const radiusX = 0.055;
    const radiusZ = 0.145;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * turns * Math.PI * 2;
      const x = -0.56 + Math.cos(angle) * radiusX;
      const z = Math.sin(angle) * radiusZ;
      const y = height / 2 - t * height;
      points.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 360, 0.0095, 7, false);
  }, []);

  useEffect(() => {
    return () => {
      coverTex.dispose();
      mapTex.dispose();
      spiralGeometry.dispose();
    };
  }, [coverTex, mapTex, spiralGeometry]);

  return (
    <group>
      {/* Back cover (deep blue) */}
      <mesh position={[0.02, 0, -0.115]} castShadow receiveShadow>
        <boxGeometry args={[1.14, 1.58, 0.022]} />
        <meshStandardMaterial color="#0B1E46" roughness={0.42} />
      </mesh>

      {/* Cream paper block */}
      <mesh position={[0.03, 0, -0.005]} castShadow receiveShadow>
        <boxGeometry args={[1.09, 1.54, 0.19]} />
        <meshStandardMaterial color="#EFE7D3" roughness={0.85} />
      </mesh>

      {/* Subtle page-edge horizontal grooves on right edge */}
      {[-0.06, -0.02, 0.02, 0.06].map((zOff, i) => (
        <mesh key={i} position={[0.578, 0, zOff]}>
          <boxGeometry args={[0.008, 1.52, 0.006]} />
          <meshStandardMaterial color="#C8BEA6" roughness={0.9} />
        </mesh>
      ))}

      {/* Dark blue spiral wire binding */}
      <mesh geometry={spiralGeometry} castShadow>
        <meshStandardMaterial color="#182C5C" roughness={0.32} metalness={0.55} />
      </mesh>

      {/* Front cover with the real 1999 Guía "T" cover artwork */}
      <group position={[-0.55, 0, 0.105]} rotation={[0, -0.06, 0]}>
        <mesh position={[0.57, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.14, 1.58, 0.022]} />
          <meshStandardMaterial color="#1D3E8A" roughness={0.38} />
        </mesh>
        {/* Front printed cover face (737x1024 aspect matched to 1.14 x 1.58) */}
        <mesh position={[0.57, 0, 0.012]}>
          <planeGeometry args={[1.14, 1.58]} />
          <meshStandardMaterial map={coverTex} roughness={0.34} metalness={0.04} />
        </mesh>
        {/* Inner page spread */}
        <mesh position={[0.57, 0, -0.012]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.1, 1.54]} />
          <meshStandardMaterial map={mapTex} roughness={0.75} />
        </mesh>
      </group>

      {/* Back map sheet visible when rotated 180° */}
      <mesh position={[0.03, 0, -0.128]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.08, 1.52]} />
        <meshStandardMaterial map={mapTex} roughness={0.7} />
      </mesh>
    </group>
  );
};
