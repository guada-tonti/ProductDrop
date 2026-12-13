// Localized finishing of the imagegen shoe study; never regenerate character pixels.
import fs from 'node:fs/promises';
import sharp from '../../tools/model-lab/node_modules/sharp/dist/index.mjs';
const dir='artwork/cruiser-shoe-wave';
const {data:original,info}=await sharp(`${dir}/original/character.webp`).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const edited=Buffer.from(original), regions=[];
for(let frame=0;frame<8;frame++){
 const ox=frame%4*256,oy=Math.floor(frame/4)*256,seen=new Set();
 const offset=(x,y)=>((oy+y)*info.width+ox+x)*4;
 const isRed=(x,y)=>{const i=offset(x,y);return original[i]>95&&original[i]>original[i+1]*1.45&&original[i]>original[i+2]*1.35&&original[i+3]>180;};
 for(let y=215;y<234;y++)for(let x=40;x<215;x++){
  const key=y*256+x;if(seen.has(key)||!isRed(x,y))continue;
  const queue=[[x,y]],pixels=[];seen.add(key);
  while(queue.length){const [px,py]=queue.pop();pixels.push([px,py]);for(const [nx,ny] of [[px-1,py],[px+1,py],[px,py-1],[px,py+1]]){const nk=ny*256+nx;if(nx<40||nx>=215||ny<215||ny>=234||seen.has(nk)||!isRed(nx,ny))continue;seen.add(nk);queue.push([nx,ny]);}}
  if(pixels.length<50)continue;
  const minX=Math.min(...pixels.map(p=>p[0])),maxX=Math.max(...pixels.map(p=>p[0])),minY=Math.min(...pixels.map(p=>p[1])),maxY=Math.max(...pixels.map(p=>p[1]));
  // Restore just the red decoration from nearby mint leather; retain original alpha.
  for(let py=minY;py<=maxY;py++)for(let px=minX;px<=maxX;px++){
   const i=offset(px,py);if(!(original[i]>original[i+1]*1.15&&original[i]>original[i+2]*1.1))continue;
   let best=Infinity,sample=-1;
   for(let sy=minY-5;sy<=maxY+3;sy++)for(let sx=minX-4;sx<=maxX+4;sx++){
    const j=offset(sx,sy),[r,g,b,a]=original.subarray(j,j+4);
    if(a<240||g<r*1.04||g<b*.97||g<75)continue;
    const distance=(sx-px)**2+(sy-py)**2;if(distance<best){best=distance;sample=j;}
   }
   if(sample<0)throw Error('Missing mint sample');original.copy(edited,i,sample,sample+3);
  }
  // Pixel-stepped, constant-width wave. Two gentle bends, no pointed hook.
  const ys=[.36,.61,.49,.29,.41],w=maxX-minX,h=maxY-minY;
  for(let px=minX;px<=maxX;px++){
   const t=(px-minX)/w*4,k=Math.min(3,Math.floor(t)),f=t-k;
   const center=minY+(ys[k]*(1-f)+ys[k+1]*f)*h;
   for(let py=minY;py<=maxY;py++){
    const dy=py-center;if(Math.abs(dy)>2)continue;
    const i=offset(px,py);const color=dy>1?[132,35,34]:dy<-.9?[218,64,53]:[186,44,40];
    for(let c=0;c<3;c++)edited[i+c]=color[c];
   }
  }
  regions.push({frame,x:ox+minX,y:oy+minY,width:w+1,height:h+1});
 }
}
if(regions.length!==16)throw Error(`Expected 16 shoe sides; found ${regions.length}`);
let changed=0;
for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
 const i=(y*info.width+x)*4;if(original[i+3]!==edited[i+3])throw Error('Alpha changed');
 if(original.subarray(i,i+4).equals(edited.subarray(i,i+4)))continue;
 if(!regions.some(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height))throw Error('Pixel outside shoe changed');changed++;
}
const output='public/games/kampus-arcade-v1/cruiser';
await sharp(edited,{raw:info}).webp({lossless:true,exact:true,effort:6}).toFile(`${output}/character.webp`);
// These two assets are exact sheet cells; preserve their existing composition.
for(const [name,frame] of [['portrait',0],['celebrate',7]]){
 const source=await sharp(`${dir}/original/${name}.webp`).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const result=Buffer.from(source.data),ox=frame%4*256,oy=Math.floor(frame/4)*256;
 for(const r of regions.filter(r=>r.frame===frame))for(let y=r.y;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++){
  const src=(y*info.width+x)*4,dst=((y-oy)*256+x-ox)*4;
  if(!original.subarray(src,src+4).equals(source.data.subarray(dst,dst+4)))throw Error(`${name} cell differs`);
  edited.copy(result,dst,src,src+4);
 }
 await sharp(result,{raw:source.info}).webp({lossless:true,exact:true,effort:6}).toFile(`${output}/${name}.webp`);
}
await fs.writeFile(`${dir}/edit-report.json`,JSON.stringify({canvas:[info.width,info.height],frames:8,changedPixels:changed,changedOutsideShoeRegions:0,alphaUnchanged:true,regions},null,2)+'\n');
await sharp(edited,{raw:info}).extract({left:65,top:203,width:128,height:45}).resize(1024,360,{kernel:'nearest'}).png().toFile('/tmp/cruiser-shoes-wave.png');
console.log(`PASS: ${regions.length} shoe sides, ${changed} changed pixels; no changes outside shoe patches; alpha and 8 cells unchanged.`);
