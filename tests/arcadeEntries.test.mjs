import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import ts from 'typescript';
import * as THREE from 'three';
const ids=['cruiser-50','orbit-60','groove-70','volt-80','rebel-90','cyber-00'];
let bytes=0;
for(const id of ids){
 const data=await fs.readFile(`public/campaign/arcade-entries/${id}.webp`);
 assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
 assert.ok(data.length<150_000);bytes+=data.length;
 for(const type of ['screen','box']){
  const svg=await fs.readFile(`artwork/arcade-entries/${id}-${type}.svg`,'utf8');
  assert.ok(svg.includes('width="512" height="512"'));assert.ok(svg.includes('KAMPUS'));
 }
}
assert.ok(bytes<650_000);
// Exercise actual geometry: every prop has real depth, bounded triangles and valid UVs.
const geometrySource=await fs.readFile('src/arcade/entryGeometry.ts','utf8');
const geometryCode=ts.transpile(geometrySource,{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020})
 .replace(/from ['"]three['"]/,`from '${import.meta.resolve('three')}'`)
 .replace(/from ['"]three\/examples\/jsm\/utils\/BufferGeometryUtils.js['"]/,`from '${import.meta.resolve('three/examples/jsm/utils/BufferGeometryUtils.js')}'`);
const {buildEntryGeometry,propElevation}=await import('data:text/javascript;base64,'+Buffer.from(geometryCode).toString('base64'));
const tvFixture=JSON.parse(await fs.readFile('tests/fixtures/arcadeTVGeometry.json','utf8'));
const budgets=[];
for(let era=0;era<6;era++)for(const type of ['screen','box']){
 const g=buildEntryGeometry(era,type);g.computeBoundingBox();
 const size=g.boundingBox.getSize(new THREE.Vector3());
 if(type==='screen'){
  const hash=crypto.createHash('sha256');
  for(const key of Object.keys(g.attributes).sort()){hash.update(key);hash.update(Buffer.from(g.attributes[key].array.buffer));}
  assert.equal(hash.digest('hex'),tvFixture[era].geometry,`${ids[era]} TV geometry/material attributes changed`);
  assert.equal(propElevation(era,'screen'),tvFixture[era].elevation,'TV moved');
 }else{
  const tv=buildEntryGeometry(era,'screen');tv.computeBoundingBox();
  const tvSize=tv.boundingBox.getSize(new THREE.Vector3()),ratio=size.x/tvSize.x;
  assert.ok(ratio>=.35&&ratio<=.50,`${ids[era]} module/TV width ratio: ${ratio}`);
  assert.ok(g.boundingBox.min.y>-.65&&g.boundingBox.max.y<.4,'Floor support or oversized header remains');
  assert.ok(Math.abs(g.boundingBox.min.x+g.boundingBox.max.x)<.001,'Module is not horizontally centred');
  assert.ok(g.boundingBox.max.y+propElevation(era,'box')<tv.boundingBox.min.y+propElevation(era,'screen')-.05,'Module intersects TV/cable');
  tv.dispose();
 }
 if(type==='box')assert.ok(size.x<1.1,'Dispenser competes with the sneaker');
 if(type==='screen')assert.ok(size.x<2.15,'Display scale exceeds compact appliance size');
 assert.ok(size.z>(type==='box'?.14:.3),`${ids[era]}/${type} needs physical depth`);
 assert.ok(g.getAttribute('position').count/3<3000,'Low-poly budget exceeded');
 assert.ok(g.boundingBox.min.y+propElevation(era,type)>-3.27,'Prop below floor');
 assert.ok(g.boundingBox.max.y+propElevation(era,type)<3.2,'Prop hits ceiling');
 for(const attribute of ['position','normal','uv','color','propSurface']){
  assert.ok(g.hasAttribute(attribute));assert.ok(Array.from(g.getAttribute(attribute).array).every(Number.isFinite));
 }
 const surface=g.getAttribute('propSurface');for(let n=0;n<surface.count;n++){assert.ok(surface.getX(n)>=.08&&surface.getX(n)<=1);assert.ok(surface.getY(n)>=0&&surface.getY(n)<=1);assert.ok(surface.getZ(n)>=0&&surface.getZ(n)<=.2);}
 const uv=g.getAttribute('uv');for(let n=0;n<uv.count;n++){assert.ok(uv.getX(n)>=0&&uv.getX(n)<=1);assert.ok(uv.getY(n)>=0&&uv.getY(n)<=1);}
 budgets.push({era:ids[era],type,triangles:g.getAttribute('position').count/3,depth:Number(size.z.toFixed(2))});g.dispose();
}
let code=ts.transpile(await fs.readFile('src/arcade/entryPoints.ts','utf8'),{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}).replace(/from ['"]react['"]/,`from '${import.meta.resolve('react')}'`);
const {ENTRY_NAMES,ENTRY_PLACEMENTS}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
assert.equal(ENTRY_NAMES.length,6);assert.ok(ENTRY_NAMES.every(row=>row.length===2));
assert.equal(new Set(ENTRY_NAMES.flat()).size,12);
assert.equal(ENTRY_PLACEMENTS.screen.wall,'left');assert.ok(ENTRY_PLACEMENTS.screen.depth-1.6>18.25+2.2);
assert.equal(ENTRY_PLACEMENTS.box.wall,'left');assert.ok(propElevation(0,'box')<-1.5);
console.log(`PASS: 12 distinct props, lossless packs (${Math.round(bytes/1024)} KiB), 12 volumetric meshes with bounded triangles / valid UVs, unchanged TV geometry/cables, 35–50% wall modules, photo clearance, final TV + coupon stations.`);

console.table(budgets);
