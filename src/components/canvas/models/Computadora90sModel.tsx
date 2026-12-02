import React, { useEffect, useMemo } from 'react';
import { createCrtScreenTexture } from '../../../utils/tunnelTextures';

export const Computadora90sModel: React.FC = () => {
  const screenTex = useMemo(() => createCrtScreenTexture(), []);

  useEffect(() => {
    return () => {
      screenTex.dispose();
    };
  }, [screenTex]);

  const beigeMain = '#E4DCC7';
  const beigeDark = '#C9BFA6';
  const beigeKeys = '#F1EADA';

  return (
    <group position={[0, -0.25, 0]}>
      {/* Clean geometric architectural desk plinth */}
      <mesh position={[0, -0.62, 0.12]} receiveShadow castShadow>
        <boxGeometry args={[2.05, 0.1, 1.55]} />
        <meshStandardMaterial color="#1B2A4A" roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.56, 0.12]}>
        <boxGeometry args={[2.07, 0.025, 1.57]} />
        <meshStandardMaterial color="#F2B705" roughness={0.4} />
      </mesh>

      {/* Horizontal Desktop Beige PC Case */}
      <group position={[0, -0.37, -0.08]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.34, 0.96]} />
          <meshStandardMaterial color={beigeMain} roughness={0.65} />
        </mesh>
        {/* Front recessed bezel */}
        <mesh position={[0, 0, 0.482]}>
          <boxGeometry args={[1.32, 0.28, 0.02]} />
          <meshStandardMaterial color={beigeDark} roughness={0.7} />
        </mesh>
        {/* 3.5" Floppy drive bay */}
        <mesh position={[0.26, 0.04, 0.495]}>
          <boxGeometry args={[0.36, 0.09, 0.018]} />
          <meshStandardMaterial color={beigeMain} roughness={0.6} />
        </mesh>
        {/* Floppy slot */}
        <mesh position={[0.26, 0.045, 0.506]}>
          <boxGeometry args={[0.28, 0.016, 0.01]} />
          <meshStandardMaterial color="#1A1E28" roughness={0.5} />
        </mesh>
        {/* Floppy eject button */}
        <mesh position={[0.38, 0.015, 0.508]}>
          <boxGeometry args={[0.045, 0.022, 0.014]} />
          <meshStandardMaterial color="#B5AB92" roughness={0.5} />
        </mesh>

        {/* 5.25" CD-ROM drive bay */}
        <mesh position={[-0.28, 0.04, 0.495]}>
          <boxGeometry args={[0.48, 0.12, 0.018]} />
          <meshStandardMaterial color={beigeMain} roughness={0.6} />
        </mesh>
        <mesh position={[-0.28, 0.05, 0.506]}>
          <boxGeometry args={[0.42, 0.055, 0.008]} />
          <meshStandardMaterial color="#CFC6AE" roughness={0.6} />
        </mesh>

        {/* Power button + Turbo LEDs */}
        <mesh position={[-0.56, -0.05, 0.5]}>
          <boxGeometry args={[0.055, 0.055, 0.024]} />
          <meshStandardMaterial color="#D42929" roughness={0.4} />
        </mesh>
        {/* Green power LED */}
        <mesh position={[-0.44, -0.04, 0.505]}>
          <boxGeometry args={[0.025, 0.018, 0.01]} />
          <meshStandardMaterial color="#3ADE5A" emissive="#25C947" emissiveIntensity={1.2} />
        </mesh>
        {/* Amber turbo LED */}
        <mesh position={[-0.38, -0.04, 0.505]}>
          <boxGeometry args={[0.025, 0.018, 0.01]} />
          <meshStandardMaterial color="#F2B705" emissive="#F2B705" emissiveIntensity={0.9} />
        </mesh>
      </group>

      {/* CRT Monitor sitting on swivel stand atop CPU */}
      <group position={[0, 0.34, -0.08]}>
        {/* Swivel pedestal */}
        <mesh position={[0, -0.49, 0.02]} castShadow>
          <cylinderGeometry args={[0.3, 0.36, 0.09, 24]} />
          <meshStandardMaterial color={beigeDark} roughness={0.7} />
        </mesh>

        {/* Front monitor bezel */}
        <mesh position={[0, 0.02, 0.22]} castShadow receiveShadow>
          <boxGeometry args={[1.06, 0.88, 0.36]} />
          <meshStandardMaterial color={beigeMain} roughness={0.62} />
        </mesh>

        {/* Tapered CRT rear tube housing */}
        <mesh position={[0, 0.02, -0.18]} castShadow>
          <boxGeometry args={[0.72, 0.62, 0.48]} />
          <meshStandardMaterial color={beigeDark} roughness={0.7} />
        </mesh>

        {/* Inner dark screen frame */}
        <mesh position={[0, 0.04, 0.402]}>
          <boxGeometry args={[0.88, 0.68, 0.015]} />
          <meshStandardMaterial color="#2C323E" roughness={0.5} />
        </mesh>

        {/* Glowing CRT screen surface */}
        <mesh position={[0, 0.04, 0.412]}>
          <planeGeometry args={[0.82, 0.62]} />
          <meshStandardMaterial
            map={screenTex}
            emissive="#ffffff"
            emissiveMap={screenTex}
            emissiveIntensity={0.72}
            roughness={0.22}
          />
        </mesh>

        {/* Monitor power LED */}
        <mesh position={[0.38, -0.35, 0.406]}>
          <boxGeometry args={[0.028, 0.018, 0.01]} />
          <meshStandardMaterial color="#42F566" emissive="#42F566" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* Mechanical beige keyboard */}
      <group position={[-0.14, -0.51, 0.56]} rotation={[0.08, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.055, 0.38]} />
          <meshStandardMaterial color={beigeMain} roughness={0.65} />
        </mesh>
        {/* Function key row */}
        <mesh position={[-0.08, 0.036, -0.13]}>
          <boxGeometry args={[0.82, 0.022, 0.045]} />
          <meshStandardMaterial color={beigeKeys} roughness={0.6} />
        </mesh>
        {/* Main alphanumeric key bed */}
        <mesh position={[-0.09, 0.036, 0.03]}>
          <boxGeometry args={[0.78, 0.024, 0.21]} />
          <meshStandardMaterial color={beigeKeys} roughness={0.6} />
        </mesh>
        {/* Numpad block */}
        <mesh position={[0.41, 0.036, 0.01]}>
          <boxGeometry args={[0.16, 0.024, 0.24]} />
          <meshStandardMaterial color={beigeDark} roughness={0.6} />
        </mesh>
      </group>

      {/* Classic Blue Mousepad + Beige Serial Mouse */}
      <group position={[0.66, -0.54, 0.56]}>
        <mesh receiveShadow>
          <boxGeometry args={[0.42, 0.012, 0.46]} />
          <meshStandardMaterial color="#143884" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.036, 0.02]} castShadow>
          <boxGeometry args={[0.14, 0.055, 0.22]} />
          <meshStandardMaterial color={beigeMain} roughness={0.55} />
        </mesh>
        {/* Two mouse buttons */}
        <mesh position={[-0.034, 0.066, -0.05]}>
          <boxGeometry args={[0.058, 0.008, 0.075]} />
          <meshStandardMaterial color={beigeDark} roughness={0.5} />
        </mesh>
        <mesh position={[0.034, 0.066, -0.05]}>
          <boxGeometry args={[0.058, 0.008, 0.075]} />
          <meshStandardMaterial color={beigeDark} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};

