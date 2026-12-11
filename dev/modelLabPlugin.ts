import type {Plugin} from 'vite';
import {createReadStream} from 'node:fs';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
/** configureServer exists only in development. Never copies private models into dist. */
export function modelLabPlugin():Plugin{
 return {name:'kampus-private-model-lab',configureServer(server){
  const root=server.config.root,local=path.join(root,'.local-models');
  server.middlewares.use(async(req,res,next)=>{
   const url=new URL(req.url||'/', 'http://localhost');if(!url.pathname.startsWith('/__model-lab/'))return next();
   try{
    if(url.pathname==='/__model-lab/manifest'){
     res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(await readFile(path.join(local,'reports/manifest.json')));return;
    }
    if(url.pathname==='/__model-lab/results'&&req.method==='POST'){
     let body='';for await(const chunk of req){body+=chunk;if(body.length>2_000_000)throw Error('Report too large');}
     const parsed=JSON.parse(body);await mkdir(path.join(local,'reports'),{recursive:true});
     const filename=`benchmark-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
     await writeFile(path.join(local,'reports',filename),JSON.stringify(parsed,null,2));res.setHeader('Content-Type','application/json');res.end(JSON.stringify({saved:filename}));return;
    }
    const manifest=JSON.parse(await readFile(path.join(local,'reports/manifest.json'),'utf8'));
    const entry=manifest.models.find((m:{id:string})=>url.pathname===`/__model-lab/models/${m.id}.glb`);
    if(!entry){res.statusCode=404;res.end('Unknown local model');return;}
    const filename=path.resolve(local,entry.file);if(!filename.startsWith(local+path.sep))throw Error('Invalid path');
    const info=await stat(filename);res.setHeader('Content-Type','model/gltf-binary');res.setHeader('Content-Length',info.size);res.setHeader('Cache-Control','no-store');
    createReadStream(filename).pipe(res);
   }catch(error){res.statusCode=500;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:String(error)}));}
  });
 }};
}
