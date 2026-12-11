// Reusable offline pipeline. Never publishes or overwrites a model.
// node scripts/model-lab/prepare.mjs --source /path/model.glb --blender /path/Blender [--workspace .local-models]
import fs from 'node:fs/promises';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';
const args=process.argv.slice(2),option=(key,fallback)=>{const i=args.indexOf(key);return i<0?fallback:args[i+1];};
const source=option('--source'),blender=option('--blender',process.env.BLENDER_BIN),local=option('--workspace','.local-models');
if(!source)throw Error('--source is required');
const root=path.resolve(fileURLToPath(new URL('../..',import.meta.url)));process.chdir(root);
const tools=path.join(root,'tools/model-lab/node_modules');
const module=path.join(tools,'meshoptimizer/index.js'),sharp=path.join(tools,'sharp/dist/index.mjs');
for(const filename of [source,module,sharp])await fs.access(filename);
await fs.mkdir(path.join(local,'masters'),{recursive:true});await fs.mkdir(path.join(local,'variants'),{recursive:true});
async function preserve(from,to){const bytes=await fs.readFile(from);try{await fs.writeFile(to,bytes,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;const existing=await fs.readFile(to);if(!existing.equals(bytes))throw Error(`Existing master differs: ${to}. Choose another workspace.`);}return crypto.createHash('sha256').update(bytes).digest('hex');}
const master=path.join(local,'masters/retro-sneaker-master-146mb.glb');const masterHash=await preserve(source,master);
const currentHash=await preserve('public/models/retro-space-sneaker.glb',path.join(local,'masters/current-textured-16mb.glb'));
function run(command,argv){const result=spawnSync(command,argv,{stdio:'inherit'});if(result.status!==0)throw Error(`${command} failed: ${result.status}`);}
const baseNames=[300,150,100,50].map(n=>path.join(local,`variants/retro-sneaker-${n}k-original-pbr.glb`));
const exists=async p=>fs.access(p).then(()=>true,()=>false);
const present=await Promise.all(baseNames.map(exists));
if(present.some(Boolean)&&!present.every(Boolean))throw Error('Partial simplification output: move it to an experiment folder before regenerating. No files overwritten.');
if(!present.every(Boolean))run(process.execPath,['scripts/model-lab/simplify.mjs',module,master,path.join(local,'variants')]);
if(blender&&!args.includes('--skip-bake'))for(const n of [300,150,100,50])for(const size of [2048,4096]){
 const prefix=path.join(local,`variants/retro-sneaker-${n}k-baked-${size===2048?'2k':'4k'}`);
 if(await exists(prefix+'.glb'))continue;
 run(blender,['--background','--factory-startup','-t','4','--python','scripts/model-lab/bake_normals.py','--',master,path.join(local,`variants/retro-sneaker-${n}k-original-pbr.glb`),String(size),prefix]);
}
run(process.execPath,['scripts/model-lab/audit.mjs',sharp,local]);
await fs.writeFile(path.join(local,'reports/master-checksums.json'),JSON.stringify({masterHash,currentHash},null,2)+'\n');
console.log('Prepared private local derivatives. No public assets changed.');
