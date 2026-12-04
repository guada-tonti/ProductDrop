import React, { useMemo } from 'react';
import * as THREE from 'three';

const cream = '#f4e6cf', blue = '#58abd0', navy = '#153b61', orange = '#f56818', yellow = '#efb51e';

// Closed elliptical sections give the shoe a rounded toe, waist and raised heel.
function loft(sections: number[][]) {
  const vertices: number[] = [], indices: number[] = [], steps = 48;
  sections.forEach(([x, width, center, height]) => {
    for (let j = 0; j <= steps; j++) {
      const angle = j / steps * Math.PI * 2;
      vertices.push(x, center + Math.sin(angle) * height, Math.cos(angle) * width);
    }
  });
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < steps; j++) {
    const a = i * (steps + 1) + j, b = a + steps + 1;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}
function Cord({ points, color = cream, radius = 0.025 }: { points: number[][]; color?: string; radius?: number }) {
  const geometry = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 48, radius, 8, false), [points, radius]);
  return <mesh geometry={geometry}><meshStandardMaterial color={color} roughness={0.8} /></mesh>;
}
function Panel({ points, color, side }: { points: number[][]; color: string; side: number }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    points.forEach(([x,y], i) => i ? shape.lineTo(x,y) : shape.moveTo(x,y)); shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.012, bevelSegments: 3, steps: 1 });
  }, [points]);
  return <mesh geometry={geometry} position={[0,0,side * 0.43]} rotation={[0,side < 0 ? Math.PI : 0,0]} scale={[side < 0 ? -1 : 1,1,1]}><meshStandardMaterial color={color} roughness={0.72} side={THREE.DoubleSide} /></mesh>;
}
export const RetroSneakerModel: React.FC = () => {
  const geometries = useMemo(() => ({
    sole: loft([[-1.53,0.01,-.44,.01],[-1.46,.36,-.43,.12],[-1.22,.52,-.43,.14],[-.7,.54,-.43,.14],[0,.44,-.42,.14],[.7,.43,-.37,.17],[1.16,.4,-.31,.18],[1.3,.25,-.29,.17],[1.34,.01,-.29,.01]]),
    upper: loft([[-1.46,.01,-.26,.01],[-1.33,.37,-.19,.17],[-.98,.48,-.12,.24],[-.5,.47,.01,.34],[0,.4,.14,.45],[.5,.38,.27,.56],[1.04,.36,.29,.65],[1.24,.22,.25,.58],[1.28,.01,.25,.01]]),
    outsole: loft([[-1.55,.01,-.57,.01],[-1.42,.38,-.56,.055],[-1.1,.53,-.56,.06],[-.6,.53,-.56,.06],[0,.44,-.55,.06],[.7,.44,-.52,.06],[1.2,.38,-.46,.06],[1.36,.01,-.44,.01]]),
  }), []);
  return <group>
    <mesh geometry={geometries.outsole}><meshStandardMaterial color={orange} roughness={0.85}/></mesh>
    <mesh geometry={geometries.sole}><meshStandardMaterial color={cream} roughness={0.85}/></mesh>
    <mesh geometry={geometries.upper}><meshStandardMaterial color={cream} roughness={0.8}/></mesh>
    {[-1,1].map(side => <group key={side}>
      <Panel side={side} color={yellow} points={[[-1.4,-.29],[-1.26,-.02],[-.97,.04],[-.65,-.02],[-.44,-.24],[-.34,-.3]]}/>
      <Panel side={side} color={yellow} points={[[.64,-.22],[.78,.4],[1.04,.77],[1.2,.59],[1.25,-.11]]}/>
      <Panel side={side} color={blue} points={[[-.53,-.02],[-.42,.23],[.32,.75],[.52,.7],[.13,.26],[-.24,-.07]]}/>
      <Cord color={orange} radius={.09} points={[[-.39,-.21,side*.46],[-.27,.07,side*.47],[.01,.28,side*.43],[.35,.25,side*.44],[.62,-.18,side*.45]]}/>
      <Cord color={cream} radius={.018} points={[[-1.35,-.25,side*.38],[-1.1,-.07,side*.49],[-.78,-.07,side*.51],[-.5,-.24,side*.48]]}/>
      <Cord color={navy} radius={.033} points={[[-.1,-.42,side*.455],[.4,-.36,side*.455],[1.12,-.26,side*.38]]}/>
      {[0,1,2].map(i => <mesh key={i} position={[.63+i*.18,-.34+i*.025,side*.46]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.052,.052,.018,24]}/><meshStandardMaterial color={cream}/></mesh>)}
      {[0,1,2].map(i => <Cord key={i} color="#c5cbd0" radius={.025} points={[[.87,.07+i*.11,side*.44],[1.15,.14+i*.11,side*.37]]}/>)}
      <mesh position={[.63,.44,side*.414]} scale={[.07,.18,.016]}><octahedronGeometry/><meshStandardMaterial color={navy}/></mesh>
      <mesh position={[.63,.44,side*.419]} scale={[.16,.035,.016]}><octahedronGeometry/><meshStandardMaterial color={navy}/></mesh>
    </group>)}
    {/* Open padded collar, with a recessed dark insole rather than a solid heel top. */}
    <mesh position={[.8,.87,0]} rotation={[Math.PI/2,0,-.1]} scale={[.35,.34,.09]}><torusGeometry args={[1,.22,12,64]}/><meshStandardMaterial color={navy} roughness={.45}/></mesh>
    <mesh position={[.8,.76,0]} scale={[.27,.035,.26]}><sphereGeometry args={[1,32,16]}/><meshStandardMaterial color="#8d7961"/></mesh>
    <mesh position={[.23,.65,0]} rotation={[0,0,-.65]} scale={[.23,.39,.28]}><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={cream}/></mesh>
    {Array.from({length:6},(_,i) => {
      const x = -.83+i*.19, y = .18+i*.093, width = .29-i*.012;
      return <group key={i}>
        {[-1,1].map(side => <mesh key={side} position={[x,y,side*width]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.048,.012,8,20]}/><meshStandardMaterial color="#b9b7b0" metalness={.8} roughness={.25}/></mesh>)}
        <Cord radius={.035} points={[[x,y,-width],[x-.035,y+.07,0],[x+.035,y,width]]}/>
        <Cord radius={.029} points={[[x+.08,y+.035,-width],[x-.03,y+.08,0],[x-.07,y+.025,width]]}/>
      </group>;
    })}
    {Array.from({length:5},(_,i) => [-1,0,1].map(j => <mesh key={`${i}-${j}`} position={[-1.22+i*.09,.035+i*.018,j*.11]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.012,10]}/><meshStandardMaterial color="#a58d6e"/></mesh>))}
    {Array.from({length:22},(_,i) => <mesh key={i} position={[-1.33+i*.117,-.59,0]}><boxGeometry args={[.018,.06,.8]}/><meshStandardMaterial color="#d74b10"/></mesh>)}
  </group>;
};
