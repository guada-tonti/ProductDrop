import React, { useEffect, useMemo } from 'react';
import { TUNNEL_HEIGHT, TUNNEL_WIDTH } from '../../data/scenes';
import { TunnelSegmentConfig } from '../../types/experience';
import { createSegmentTextures } from '../../utils/tunnelTextures';

interface TunnelSegmentProps {
  segment: TunnelSegmentConfig;
}

export const TunnelSegment: React.FC<TunnelSegmentProps> = ({ segment }) => {
  const textures = useMemo(() => createSegmentTextures(segment), [segment]);

  useEffect(() => {
    return () => {
      textures.left.dispose();
      textures.right.dispose();
      textures.ceiling.dispose();
      textures.floor.dispose();
    };
  }, [textures]);

  const zCenter = segment.zStart - segment.length / 2;
  const halfW = TUNNEL_WIDTH / 2;
  const halfH = TUNNEL_HEIGHT / 2;

  return (
    <group position={[0, 0, zCenter]}>
      {/* Left Wall (normal +X) */}
      <mesh position={[-halfW, 0, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[segment.length, TUNNEL_HEIGHT]} />
        <meshStandardMaterial
          map={textures.left}
          roughness={0.88}
          metalness={0.02}
          emissive="#ffffff"
          emissiveMap={textures.left}
          emissiveIntensity={0.42}
        />
      </mesh>

      {/* Right Wall (normal -X) */}
      <mesh position={[halfW, 0, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[segment.length, TUNNEL_HEIGHT]} />
        <meshStandardMaterial
          map={textures.right}
          roughness={0.88}
          metalness={0.02}
          emissive="#ffffff"
          emissiveMap={textures.right}
          emissiveIntensity={0.42}
        />
      </mesh>

      {/* Ceiling (normal -Y) */}
      <mesh position={[0, halfH, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[TUNNEL_WIDTH, segment.length]} />
        <meshStandardMaterial
          map={textures.ceiling}
          roughness={0.9}
          metalness={0.02}
          emissive="#ffffff"
          emissiveMap={textures.ceiling}
          emissiveIntensity={0.42}
        />
      </mesh>

      {/* Floor (normal +Y) */}
      <mesh position={[0, -halfH, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[TUNNEL_WIDTH, segment.length]} />
        <meshStandardMaterial
          map={textures.floor}
          roughness={0.85}
          metalness={0.04}
          emissive="#ffffff"
          emissiveMap={textures.floor}
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Architectural divider rib at segment entrance */}
      <group position={[0, 0, segment.length / 2]}>
        <mesh position={[-halfW + 0.04, 0, 0]}>
          <boxGeometry args={[0.08, TUNNEL_HEIGHT, 0.14]} />
          <meshStandardMaterial color={segment.palette.divider} roughness={0.5} />
        </mesh>
        <mesh position={[halfW - 0.04, 0, 0]}>
          <boxGeometry args={[0.08, TUNNEL_HEIGHT, 0.14]} />
          <meshStandardMaterial color={segment.palette.divider} roughness={0.5} />
        </mesh>
        <mesh position={[0, halfH - 0.04, 0]}>
          <boxGeometry args={[TUNNEL_WIDTH, 0.08, 0.14]} />
          <meshStandardMaterial color={segment.palette.divider} roughness={0.5} />
        </mesh>
        <mesh position={[0, -halfH + 0.04, 0]}>
          <boxGeometry args={[TUNNEL_WIDTH, 0.08, 0.14]} />
          <meshStandardMaterial color={segment.palette.divider} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};

