// Offline tool: node scripts/optimize-images.mjs /path/to/sharp/dist/index.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const sharp=(await import(pathToFileURL(process.argv[2]).href)).default;
const root='public/campaign';const report=[];const manifest={};
for(const folder of ['editorial','products']){
 for(const file of (await fs.readdir(`${root}/${folder}`)).filter(f=>f.endsWith('.png')).sort()){
  const source=`${root}/${folder}/${file}`,target=source.replace(/\.png$/,'.webp');
  const before=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  await sharp(source).keepMetadata().webp({lossless:true,effort:6,exact:true}).toFile(target);
  const after=await sharp(target).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(before.info.width!==after.info.width||before.info.height!==after.info.height||!before.data.equals(after.data))throw Error(`Pixel mismatch: ${source}`);
  const original=(await fs.stat(source)).size,optimized=(await fs.stat(target)).size;
  const useWebp=optimized<original;
  manifest[`campaign/${folder}/${file}`]=`campaign/${folder}/${file.replace(/\.png$/,useWebp?'.webp':'.png')}`;
  report.push({file:`${folder}/${file}`,original,optimized,served:useWebp?'webp':'png',pixelsIdentical:true});
  console.log(file,original,optimized,useWebp?'WebP':'keep PNG');
 }
}
await fs.writeFile('src/data/optimizedImages.json',JSON.stringify(manifest,null,2)+'\n');
await fs.writeFile('scripts/image-optimization-report.json',JSON.stringify(report,null,2)+'\n');
console.log('TOTAL',report.reduce((n,r)=>n+r.original,0),report.reduce((n,r)=>n+Math.min(r.original,r.optimized),0));
