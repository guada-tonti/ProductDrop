import assert from 'node:assert/strict';import fs from 'node:fs/promises';import crypto from 'node:crypto';import ts from 'typescript';import * as THREE from 'three';
const root=new URL('../',import.meta.url);
const source=await fs.readFile(new URL('src/components/canvas/models/ObjectAssetRenderer.tsx',root),'utf8');
const disposeSource=source.slice(source.indexOf('export function disposeModel'),source.indexOf('const GltfAsset'));
const code=ts.transpileModule(`import * as THREE from '${import.meta.resolve('three')}';\n${disposeSource}`,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
const {disposeModel}=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const scene=new THREE.Group(),geometry=new THREE.BoxGeometry(),texture=new THREE.Texture({close(){closed++;}}),material=new THREE.MeshStandardMaterial({map:texture,normalMap:texture});
let geometryDisposals=0,materialDisposals=0,textureDisposals=0,closed=0;
geometry.addEventListener('dispose',()=>geometryDisposals++);material.addEventListener('dispose',()=>materialDisposals++);texture.addEventListener('dispose',()=>textureDisposals++);
scene.add(new THREE.Mesh(geometry,material),new THREE.Mesh(geometry,material));disposeModel(scene);
assert.equal(scene.children.length,0);assert.equal(geometryDisposals,1);assert.equal(materialDisposals,1);assert.equal(textureDisposals,1);assert.equal(closed,1);
console.log('PASS: unique geometry/material/texture disposal, decoded bitmap release, scene cleared');
const digest=async name=>crypto.createHash('sha256').update(await fs.readFile(new URL(name,root))).digest('hex');
assert.equal(await digest('public/models/retro-space-sneaker.glb'),'1b329bb5976ec92bfc5522b98ce4b6756c601581387fac08a10ba23c8f623094');
let manifest;try{manifest=JSON.parse(await fs.readFile(new URL('.local-models/reports/manifest.json',root)));}catch{console.log('SKIP: private model manifest not installed on this machine');process.exit(0);}
assert.equal(await digest('.local-models/masters/current-textured-16mb.glb'),await digest('public/models/retro-space-sneaker.glb'));
assert.equal(await digest('.local-models/masters/retro-sneaker-master-146mb.glb'),'31d0bb628456f9d4bb0b6a9a998ca233716af2c5eeec39afc793abc3a6c041be');
const master=manifest.models.find(m=>m.id==='master');
assert.equal(manifest.models.length,14);
for(const m of manifest.models.filter(m=>!['master','current'].includes(m.id))){
 const target=parseInt(m.id)*1000;assert.ok(Math.abs(m.triangles-target)<target*.01,`${m.id} triangle target`);assert.equal(m.materials,1);assert.equal(m.drawCalls,1);
 for(const role of ['color','metallicRoughness'])assert.equal(m.textures.find(t=>t.role===role).sha256,master.textures.find(t=>t.role===role).sha256,`${m.id} unchanged ${role}`);
 const originalPBR=master.materialDefinitions[0].pbrMetallicRoughness;assert.deepEqual(m.materialDefinitions[0].pbrMetallicRoughness,originalPBR);
 if(!m.id.includes('-'))assert.equal(m.textures.find(t=>t.role==='normal').sha256,master.textures.find(t=>t.role==='normal').sha256);
}
console.log('PASS: masters unchanged, 14 separate versions, triangle targets, original PBR/color/metallic/roughness preserved');
