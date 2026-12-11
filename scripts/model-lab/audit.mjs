// Usage: node scripts/model-lab/audit.mjs /path/to/sharp/dist/index.mjs
import fs from 'node:fs/promises';import path from 'node:path';import crypto from 'node:crypto';import {pathToFileURL} from 'node:url';
const sharp=(await import(pathToFileURL(process.argv[2]).href)).default;
const local=process.argv[3]||'.local-models',models=[];
const entries=[['current','Actual · 40k / 16MB','masters/current-textured-16mb.glb'],['master','Maestro · 4,84M / LOCAL','masters/retro-sneaker-master-146mb.glb'],...[300,150,100,50].flatMap(n=>[[`${n}k`,`${n}.000 · PBR original`,`variants/retro-sneaker-${n}k-original-pbr.glb`],...['2k','4k'].map(k=>[`${n}k-${k}`,`${n}.000 · normales ${k.toUpperCase()}`,`variants/retro-sneaker-${n}k-baked-${k}.glb`])])];
for(const[id,label,file]of entries){
 let b;try{b=await fs.readFile(path.join(local,file));}catch{continue;}
 const length=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+length)),bin=b.subarray(28+length),textures=[];
 const primitives=j.meshes.flatMap(m=>m.primitives);let geometryBytes=0;const views=new Set();
 for(const p of primitives)for(const index of [...Object.values(p.attributes),p.indices]){const a=j.accessors[index];if(a?.bufferView!==undefined)views.add(a.bufferView);}
 for(const index of views)geometryBytes+=j.bufferViews[index].byteLength;
 for(const[i,image]of (j.images||[]).entries()){
  const v=j.bufferViews[image.bufferView],bytes=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),m=await sharp(bytes).metadata();
  const roles=[];for(const mat of j.materials||[]){for(const[role,tex]of Object.entries({color:mat.pbrMetallicRoughness?.baseColorTexture,metallicRoughness:mat.pbrMetallicRoughness?.metallicRoughnessTexture,normal:mat.normalTexture,occlusion:mat.occlusionTexture}))if(tex&&j.textures[tex.index].source===i)roles.push(role);}
  textures.push({width:m.width,height:m.height,bytes:bytes.length,role:roles.join('/'),sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
 }
 const triangles=primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0),vertices=[...new Set(primitives.map(p=>p.attributes.POSITION))].reduce((n,a)=>n+j.accessors[a].count,0);
 for(const p of primitives){const a=j.accessors[p.indices],v=j.bufferViews[a.bufferView],data=bin.subarray((v.byteOffset||0)+(a.byteOffset||0));const size=a.componentType===5125?4:2;for(let i=0;i<a.count;i++){const idx=size===4?data.readUInt32LE(i*4):data.readUInt16LE(i*2);if(idx>=j.accessors[p.attributes.POSITION].count)throw Error(`Invalid index in ${file}`);}}
 models.push({id,label,file,bytes:b.length,triangles,vertices,materials:j.materials.length,drawCalls:primitives.length,textures,geometryBytes,estimatedGpuMiB:(geometryBytes+textures.reduce((n,t)=>n+t.width*t.height*4*4/3,0))/1024**2,sha256:crypto.createHash('sha256').update(b).digest('hex'),materialDefinitions:j.materials});
}
await fs.mkdir(path.join(local,'reports'),{recursive:true});await fs.writeFile(path.join(local,'reports/manifest.json'),JSON.stringify({created:new Date().toISOString(),models},null,2)+'\n');
console.log(models.map(m=>({id:m.id,MB:+(m.bytes/1e6).toFixed(2),triangles:m.triangles,vertices:m.vertices,textures:m.textures.map(t=>`${t.role}:${t.width}`).join(','),gpuMiB:+m.estimatedGpuMiB.toFixed(2)})));
