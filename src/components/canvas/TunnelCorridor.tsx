import React, { useEffect, useMemo } from 'react';
import { PALETTE, TUNNEL_HEIGHT, TUNNEL_SEGMENTS, TUNNEL_WIDTH } from '../../data/scenes';
import { createCollarTexture, createEndPortalTexture } from '../../utils/tunnelTextures';
import { TunnelSegment } from './TunnelSegment';

export const TunnelCorridor: React.FC = () => {
  const collarTexture = useMemo(() => createCollarTexture(), []);
  const endPortalTexture = useMemo(() => createEndPortalTexture(), []);

  useEffect(() => {
    return () => {
      collarTexture.dispose();
      endPortalTexture.dispose();
    };
  }, [collarTexture, endPortalTexture]);

  const halfW = TUNNEL_WIDTH / 2;
  const halfH = TUNNEL_HEIGHT / 2;

  // Front collar spans from z = +5.5 to z = -4.5 (length 10, center +0.5)
  const collarLength = 10;
  const collarCenterZ = 0.5;

  const lastSeg = TUNNEL_SEGMENTS[TUNNEL_SEGMENTS.length - 1];
  const endWallZ = lastSeg.zStart - lastSeg.length;

  return (
    <group>
      {/* Entry Collar (prevents empty edges behind initial camera frustum) */}
      <group position={[0, 0, collarCenterZ]}>
        <mesh position={[-halfW, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[collarLength, TUNNEL_HEIGHT]} />
          <meshStandardMaterial
            map={collarTexture}
            color={PALETTE.deepBlue}
            emissive={PALETTE.deepBlue}
            emissiveIntensity={0.45}
            roughness={0.9}
          />
        </mesh>
        <mesh position={[halfW, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[collarLength, TUNNEL_HEIGHT]} />
          <meshStandardMaterial
            map={collarTexture}
            color={PALETTE.deepBlue}
            emissive={PALETTE.deepBlue}
            emissiveIntensity={0.45}
            roughness={0.9}
          />
        </mesh>
        <mesh position={[0, halfH, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[TUNNEL_WIDTH, collarLength]} />
          <meshStandardMaterial
            map={collarTexture}
            color={PALETTE.deepBlue}
            emissive={PALETTE.deepBlue}
            emissiveIntensity={0.45}
            roughness={0.9}
          />
        </mesh>
        <mesh position={[0, -halfH, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[TUNNEL_WIDTH, collarLength]} />
          <meshStandardMaterial
            map={collarTexture}
            color={PALETTE.deepBlue}
            emissive={PALETTE.deepBlue}
            emissiveIntensity={0.45}
            roughness={0.9}
          />
        </mesh>
      </group>

      {/* Modular Tunnel Segments */}
      {TUNNEL_SEGMENTS.map((segment) => (
        <TunnelSegment key={segment.id} segment={segment} />
      ))}

      {/* Back Portal Wall */}
      <mesh position={[0, 0, endWallZ]}>
        <planeGeometry args={[TUNNEL_WIDTH, TUNNEL_HEIGHT]} />
        <meshStandardMaterial
          map={endPortalTexture}
          emissive="#ffffff"
          emissiveMap={endPortalTexture}
          emissiveIntensity={0.48}
          roughness={0.85}
        />
      </mesh>
    </group>
  );
};

