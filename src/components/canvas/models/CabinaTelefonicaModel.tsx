import React, { useMemo } from 'react';
import * as THREE from 'three';

export const CabinaTelefonicaModel: React.FC = () => {
  // Coiled handset cord geometry
  const cordGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const turns = 11;
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * turns * Math.PI * 2;
      const x = -0.18 + Math.cos(angle) * 0.026;
      const z = 0.14 + Math.sin(angle) * 0.026;
      const y = 0.28 - t * 0.42;
      points.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 80, 0.0085, 8, false);
  }, []);

  const keypadButtons = useMemo(() => {
    const list: [number, number][] = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        list.push([-0.045 + col * 0.045, 0.055 - row * 0.042]);
      }
    }
    return list;
  }, []);

  return (
    <group position={[0, -0.15, 0]}>
      {/* Base sidewalk / steel mounting plate */}
      <mesh position={[0, -1.52, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.92, 0.08, 0.92]} />
        <meshStandardMaterial color="#1B2230" roughness={0.7} metalness={0.3} />
      </mesh>

      {/* Main vertical steel post */}
      <mesh position={[0, -0.45, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 2.15, 0.18]} />
        <meshStandardMaterial color="#9BA5B8" roughness={0.35} metalness={0.65} />
      </mesh>

      {/* Post yellow collar stripe */}
      <mesh position={[0, -0.78, -0.22]}>
        <boxGeometry args={[0.195, 0.18, 0.195]} />
        <meshStandardMaterial color="#F2B705" roughness={0.4} />
      </mesh>

      {/* Iconic 90s curved/faceted hood */}
      <group position={[0, 0.72, 0.05]}>
        {/* Top cap (yellow acrylic) */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <boxGeometry args={[0.96, 0.14, 0.86]} />
          <meshStandardMaterial color="#F2B705" roughness={0.28} />
        </mesh>

        {/* Illuminated blue header fascia */}
        <mesh position={[0, 0.44, 0.39]} castShadow>
          <boxGeometry args={[0.94, 0.15, 0.1]} />
          <meshStandardMaterial
            color="#0D3B94"
            emissive="#1554CC"
            emissiveIntensity={0.45}
            roughness={0.25}
          />
        </mesh>

        {/* Red decorative accent strip under header */}
        <mesh position={[0, 0.35, 0.395]}>
          <boxGeometry args={[0.92, 0.035, 0.08]} />
          <meshStandardMaterial color="#D42929" roughness={0.35} />
        </mesh>

        {/* Back hood panel (deep blue) */}
        <mesh position={[0, 0.02, -0.37]} castShadow>
          <boxGeometry args={[0.94, 0.96, 0.08]} />
          <meshStandardMaterial color="#0B2358" roughness={0.35} />
        </mesh>

        {/* Left translucent blue acrylic side panel */}
        <mesh position={[-0.45, 0.02, 0.01]}>
          <boxGeometry args={[0.04, 0.94, 0.76]} />
          <meshStandardMaterial
            color="#1E60C8"
            transparent
            opacity={0.58}
            roughness={0.15}
            metalness={0.1}
          />
        </mesh>

        {/* Right translucent blue acrylic side panel */}
        <mesh position={[0.45, 0.02, 0.01]}>
          <boxGeometry args={[0.04, 0.94, 0.76]} />
          <meshStandardMaterial
            color="#1E60C8"
            transparent
            opacity={0.58}
            roughness={0.15}
            metalness={0.1}
          />
        </mesh>

        {/* Side yellow frame rails */}
        <mesh position={[-0.45, 0.02, 0.4]}>
          <boxGeometry args={[0.055, 0.96, 0.055]} />
          <meshStandardMaterial color="#F2B705" roughness={0.35} />
        </mesh>
        <mesh position={[0.45, 0.02, 0.4]}>
          <boxGeometry args={[0.055, 0.96, 0.055]} />
          <meshStandardMaterial color="#F2B705" roughness={0.35} />
        </mesh>

        {/* Shelf / tray below phone */}
        <mesh position={[0, -0.45, 0.04]} castShadow>
          <boxGeometry args={[0.88, 0.06, 0.72]} />
          <meshStandardMaterial color="#182238" roughness={0.5} />
        </mesh>
      </group>

      {/* Payphone unit mounted inside the hood */}
      <group position={[0, 0.64, -0.14]}>
        {/* Brushed stainless housing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.58, 0.2]} />
          <meshStandardMaterial color="#C8D0DC" roughness={0.32} metalness={0.68} />
        </mesh>

        {/* Dark front faceplate */}
        <mesh position={[0.04, 0.02, 0.105]}>
          <boxGeometry args={[0.28, 0.46, 0.02]} />
          <meshStandardMaterial color="#1C2434" roughness={0.55} />
        </mesh>

        {/* Small backlit LCD screen */}
        <mesh position={[0.04, 0.17, 0.118]}>
          <boxGeometry args={[0.18, 0.065, 0.01]} />
          <meshStandardMaterial
            color="#88D96B"
            emissive="#54A838"
            emissiveIntensity={0.55}
            roughness={0.3}
          />
        </mesh>

        {/* Chrome 3x4 keypad */}
        <group position={[0.04, -0.01, 0.12]}>
          {keypadButtons.map(([kx, ky], idx) => (
            <mesh key={idx} position={[kx, ky, 0]}>
              <boxGeometry args={[0.032, 0.028, 0.018]} />
              <meshStandardMaterial color="#E6EBF4" roughness={0.25} metalness={0.5} />
            </mesh>
          ))}
        </group>

        {/* Card slot + cospel coin slot */}
        <mesh position={[0.12, 0.17, 0.12]}>
          <boxGeometry args={[0.022, 0.08, 0.015]} />
          <meshStandardMaterial color="#F2B705" roughness={0.35} />
        </mesh>
        <mesh position={[0.04, -0.18, 0.12]}>
          <boxGeometry args={[0.12, 0.065, 0.02]} />
          <meshStandardMaterial color="#0E121B" roughness={0.6} />
        </mesh>

        {/* Handset cradle (left side of phone unit) */}
        <mesh position={[-0.16, 0.14, 0.11]}>
          <boxGeometry args={[0.08, 0.1, 0.08]} />
          <meshStandardMaterial color="#8A94A6" roughness={0.4} metalness={0.5} />
        </mesh>

        {/* Classic chunky black/navy handset */}
        <group position={[-0.17, 0.05, 0.16]}>
          {/* Handset bar */}
          <mesh castShadow>
            <boxGeometry args={[0.06, 0.34, 0.055]} />
            <meshStandardMaterial color="#101520" roughness={0.42} />
          </mesh>
          {/* Earpiece */}
          <mesh position={[0, 0.13, -0.035]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.05, 16]} />
            <meshStandardMaterial color="#101520" roughness={0.42} />
          </mesh>
          {/* Mouthpiece */}
          <mesh position={[0, -0.13, -0.035]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.042, 0.05, 16]} />
            <meshStandardMaterial color="#101520" roughness={0.42} />
          </mesh>
        </group>

        {/* Coiled cord */}
        <mesh geometry={cordGeometry}>
          <meshStandardMaterial color="#141820" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};

