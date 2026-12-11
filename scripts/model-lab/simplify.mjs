// Offline, local-only derivatives. Usage: node simplify.mjs <meshoptimizer module> <master.glb> <output-dir>
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {MeshoptSimplifier}=await import(pathToFileURL(process.argv[2]).href);await MeshoptSimplifier.ready;
const input=await fs.readFile(process.argv[3]);const length=input.readUInt32LE(12);
const original=JSON.parse(input.subarray(20,20+length).toString());const bin=input.subarray(28+length);
if(original.meshes?.length!==1||original.meshes[0].primitives.length!==1)throw Error('This pipeline expects one mesh/primitive. Split and process multi-material assets explicitly.');
const primitive=original.meshes[0].primitives[0];
if(Object.keys(primitive.attributes).sort().join(',')!=='NORMAL,POSITION,TEXCOORD_0')throw Error('Unsupported vertex attributes: adapt the pipeline before processing this source.');
for(const [name,type] of [['POSITION','VEC3'],['NORMAL','VEC3'],['TEXCOORD_0','VEC2']]){
 const a=original.accessors[primitive.attributes[name]],v=original.bufferViews[a.bufferView];
 if(a.componentType!==5126||a.type!==type||a.byteOffset||v.byteStride||a.sparse)throw Error(`Expected tightly packed Float32 ${name}; decode layout first.`);
}
const sourceIndices=original.accessors[primitive.indices];
if(sourceIndices.componentType!==5125||sourceIndices.byteOffset||sourceIndices.sparse)throw Error('Expected tightly packed Uint32 indices; decode layout first.');
if(original.buffers.length!==1||original.images.some(image=>image.bufferView===undefined))throw Error('Expected self-contained binary GLB.');
function stream(index){const a=original.accessors[index],v=original.bufferViews[a.bufferView];return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
const positions=new Float32Array(Uint8Array.from(stream(primitive.attributes.POSITION)).buffer);
const normals=new Float32Array(Uint8Array.from(stream(primitive.attributes.NORMAL)).buffer);
const uvs=new Float32Array(Uint8Array.from(stream(primitive.attributes.TEXCOORD_0)).buffer);
const indices=new Uint32Array(Uint8Array.from(stream(primitive.indices)).buffer);
const attributes=new Float32Array(positions.length/3*5);
for(let i=0;i<positions.length/3;i++){attributes.set(normals.subarray(i*3,i*3+3),i*5);attributes.set(uvs.subarray(i*2,i*2+2),i*5+3);}
await fs.mkdir(process.argv[4],{recursive:true});
const reports=[];
for(const triangles of [300000,150000,100000,50000]){
 const started=performance.now();
 const [reduced,error]=MeshoptSimplifier.simplifyWithAttributes(indices,positions,3,attributes,5,[.05,.05,.05,.25,.25],null,triangles*3,1,['Regularize','PreserveFolds','Permissive']);
 const [remap,vertices]=MeshoptSimplifier.compactMesh(reduced);
 const json=structuredClone(original);const chunks=[];let offset=0;json.bufferViews=[];
 function append(data,target){const padding=(4-offset%4)%4;if(padding){chunks.push(Buffer.alloc(padding));offset+=padding;}const view={buffer:0,byteOffset:offset,byteLength:data.length,...(target?{target}:{})};json.bufferViews.push(view);chunks.push(data);offset+=data.length;return json.bufferViews.length-1;}
 for(const [accessorIndex,array,stride]of [[primitive.attributes.POSITION,positions,3],[primitive.attributes.NORMAL,normals,3],[primitive.attributes.TEXCOORD_0,uvs,2]]){
  const compact=new Float32Array(vertices*stride);
  for(let old=0;old<remap.length;old++){const next=remap[old];if(next!==0xffffffff)compact.set(array.subarray(old*stride,old*stride+stride),next*stride);}
  const a=json.accessors[accessorIndex];a.bufferView=append(Buffer.from(compact.buffer),34962);a.count=vertices;delete a.byteOffset;
  if(accessorIndex===primitive.attributes.POSITION){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<compact.length;i++){const k=i%3;a.min[k]=Math.min(a.min[k],compact[i]);a.max[k]=Math.max(a.max[k],compact[i]);}}
 }
 const indexAccessor=json.accessors[primitive.indices];indexAccessor.bufferView=append(Buffer.from(reduced.buffer,reduced.byteOffset,reduced.byteLength),34963);indexAccessor.count=reduced.length;indexAccessor.componentType=5125;delete indexAccessor.byteOffset;
 for(const [i,image]of original.images.entries()){const v=original.bufferViews[image.bufferView];json.images[i].bufferView=append(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));}
 json.buffers=[{byteLength:offset}];json.asset.generator='KAMPUS model-lab: attribute-aware QEM, unchanged PBR/UV/normals and embedded textures';
 let text=Buffer.from(JSON.stringify(json));if(text.length%4)text=Buffer.concat([text,Buffer.alloc(4-text.length%4,32)]);
 let payload=Buffer.concat(chunks);if(payload.length%4)payload=Buffer.concat([payload,Buffer.alloc(4-payload.length%4)]);
 const header=Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+text.length+payload.length,8);header.writeUInt32LE(text.length,12);header.writeUInt32LE(0x4e4f534a,16);
 const binHeader=Buffer.alloc(8);binHeader.writeUInt32LE(payload.length);binHeader.writeUInt32LE(0x004e4942,4);
 const output=Buffer.concat([header,text,binHeader,payload]);const filename=`retro-sneaker-${Math.round(triangles/1000)}k-original-pbr.glb`;
 await fs.writeFile(path.join(process.argv[4],filename),output,{flag:'wx'});
 const report={filename,targetTriangles:triangles,triangles:reduced.length/3,vertices,bytes:output.length,relativeSimplificationError:error,seconds:(performance.now()-started)/1000,method:'attribute-aware QEM; normal weights .05, UV weights .25; regularize/preserve folds/permissive attribute seams; direct from master'};
 reports.push(report);console.log(JSON.stringify(report));
}
await fs.writeFile(path.join(process.argv[4],'geometry-report.json'),JSON.stringify(reports,null,2)+'\n');
