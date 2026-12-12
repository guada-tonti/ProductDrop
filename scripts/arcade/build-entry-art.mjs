/** Original front graphics for real low-poly props. Bodies, depth and controls are geometry. */
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('../../tools/model-lab/node_modules/sharp');
const editions=[
 ['cruiser-50','CRUISER 50','#a12b36','#9fbeab','#f7e7c8','DINER REWARDS'],
 ['orbit-60','ORBIT 60','#ec6826','#8dc5dd','#f8e8c7','MISSION REWARDS'],
 ['groove-70','GROOVE 70','#b94823','#3d7971','#ffe1a4','GOOD VIBES CLUB'],
 ['volt-80','VOLT 80','#f31579','#c9f13b','#eaf5ff','POWER-UP BOX'],
 ['rebel-90','REBEL 90','#b62d38','#4e999c','#eee5cd','COURTSIDE PERKS'],
 ['cyber-00','CYBER 00','#cc82b2','#88cce5','#e7eff8','REWARD.EXE'],
];
const text=(s,x,y,size,color,extra='')=>`<text x="${x}" y="${y}" fill="${color}" font-family="Arial,sans-serif" font-size="${size}" font-weight="800" ${extra}>${s.replaceAll('&','&amp;')}</text>`;
const rect=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const brand=(y,color,size=42)=>text('KAMPUS',42,y,size,color,'font-style="italic" letter-spacing="-2"');
const label=(s,y,color)=>text(s,42,y,17,color,'letter-spacing="3"');
const wrap=(body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="glass" x2=".3" y2="1"><stop stop-color="#253c48"/><stop offset=".6" stop-color="#0c1724"/><stop offset="1" stop-color="#284353"/></linearGradient><pattern id="fibres" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M4 7h6m18 6h4M12 29h8m17 11h5M5 43h3M39 4h7" stroke="#473e31" stroke-opacity=".07" stroke-width=".7"/><path d="M9 14h5m20 13h6M15 40h8" stroke="#fff" stroke-opacity=".22" stroke-width="1"/></pattern><radialGradient id="screenShade"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".48"/></radialGradient><linearGradient id="paperShade" x2=".2" y2="1"><stop stop-color="#fff" stop-opacity=".13"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#302117" stop-opacity=".12"/></linearGradient><linearGradient id="shine" x2=".7" y2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${body}</svg>`;
function screen(i,e){
 const [,name,a,b,c]=e;
 const background=['#263c36','#243d3e','#352b21','#182738','#222d30','#1d3544'][i];
 const ink=['#d1d9b8','#ded7a7','#e2c9a0','#9bd1c9','#d6d8c5','#c0d8e0'][i];
 const words=['PLAY FOR','PERKS'];
 let out=rect(0,0,512,512,background);
 const font=i===0||i===2?'Georgia,serif':i===1||i===3?'monospace':'Arial,sans-serif';
 out+=text('KAMPUS / '+name,35,50,16,ink,'letter-spacing="3"');
 out+=`<text x="32" y="220" fill="${ink}" font-family="${font}" font-size="${[84,72,86,78,84,78][i]}" font-weight="700" letter-spacing="${i===1?5:-2}">${words[0]}</text>`;
 out+=`<text x="29" y="330" fill="${ink}" font-family="${font}" font-size="${[100,100,104,104,100,100][i]}" font-weight="700" letter-spacing="-2">${words[1]}</text>`;
 out+=rect(35,376,442,2,ink,'opacity=".35"')+text('UNLOCK REWARDS',35,434,21,ink,'letter-spacing="4"');
 if(i===0)out+=`<path d="M50 102H462M78 110H434" stroke="${ink}" stroke-opacity=".38" fill="none"/>`;
 if(i===1)for(const x of [20,492])out+=`<path d="M${x} 90v278" stroke="${ink}" stroke-opacity=".25" stroke-dasharray="2 14"/>`;
 if(i===2)for(let n=0;n<3;n++)out+=rect(35,466+n*5,442,3,['#c98639','#a64d28','#517e65'][n]);
 if(i===4)out+=text('HOME  90     VISITOR  00',35,478,15,ink,'letter-spacing="3"');
 if(i===5)out+=text('CONNECTED / IC26',35,478,14,ink,'letter-spacing="2"');
 if(i<5)for(let y=3;y<512;y+=5)out+=rect(0,y,512,1,'#000','opacity=".07"');
 out+=rect(0,0,512,512,'none','stroke="#0b1111" stroke-opacity=".6" stroke-width="20"');
 out+=`<path d="M0 0H512V38L0 158Z" fill="url(#shine)"/>`;
 return wrap(out);
}
function box(i,e){
 const [,name,a,b,c]=e;
 const captions=['DISCOUNT TICKETS','MISSION PASSES','GOOD VIBES CLUB','BONUS TICKETS','COURTSIDE PASSES','REWARD PRINTER'];
 let out=rect(0,0,512,512,i===3?'#ddd6bd':'#eee5ce');
 out+=brand(83,'#343b36',58)+rect(35,111,442,3,a);
 out+=text(captions[i],35,166,24,'#333b37','letter-spacing="2"');
 out+=text(i===5?'PRINT YOUR':'PLAY /',31,288,i===5?59:88,'#303934')+text(i===5?'PERKS':'GET PERKS',32,378,i===5?85:65,'#303934');
 out+=text('IC26  /  '+name,35,469,17,'#495044','letter-spacing="2"');
 out+=rect(0,0,512,512,'url(#fibres)')+rect(0,488,512,24,'url(#paperShade)');
 return wrap(out);
}
// Material swatches are baked, neutral and shared by every era's vertex colours.
// Coordinates occupy only the old white portion of the fourth tile.
function swatch(kind,size){
 const pixels=Buffer.alloc(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const noise=(((x%16)*37+(y%16)*73+((x%16)*(y%16))%17)%7)-3;
  const edge=Math.pow(Math.max(Math.abs(x/(size-1)-.5)*2,Math.abs(y/(size-1)-.5)*2),12);
  let v=246+noise*.55;
  if(kind==='metal')v=225+18*Math.sin(y/size*7.2)+8*Math.cos(y/size*22)+noise*.5+(y%4===0?-7:0);
  if(kind==='paper')v=247+noise*.65-edge*14+(y%17===0?-3:0);
  if(kind==='wood')v=233+9*Math.sin(x*.35+Math.sin(y*.035)*2)+7*Math.sin(x*.93+y*.007)+noise*.4-edge*8;
  if(kind==='paint')v=247+noise*.5-edge*14+6*(1-y/size);
  if(kind==='plastic')v=240+noise*.8-edge*10;
  if(kind==='rubber')v=232+noise*.6+((x%5===0||y%5===0)?-13:0);
  const value=Math.max(0,Math.min(255,Math.round(v/4)*4)),offset=(y*size+x)*4;
  pixels[offset]=pixels[offset+1]=pixels[offset+2]=value;pixels[offset+3]=255;
 }
 return sharp(pixels,{raw:{width:size,height:size,channels:4}}).png().toBuffer();
}
const swatches=await Promise.all([['metal',256,768,512],['paper',256,512,768],['wood',128,768,768],['paint',128,896,768],['plastic',128,768,896],['rubber',128,896,896]].map(async([kind,size,left,top])=>({input:await swatch(kind,size),left,top})));
await fs.mkdir('public/campaign/arcade-entries',{recursive:true});await fs.mkdir('artwork/arcade-entries',{recursive:true});
for(let i=0;i<editions.length;i++){
 const e=editions[i],drawings=[screen(i,e),box(i,e)],inputs=[];
 for(let j=0;j<2;j++){
  await fs.writeFile(`artwork/arcade-entries/${e[0]}-${['screen','box'][j]}.svg`,drawings[j]);
  inputs.push({input:await sharp(Buffer.from(drawings[j])).png().toBuffer(),left:j%2*512,top:Math.floor(j/2)*512});
 }
 // Fourth tile: coupon graphic and six neutral material swatches.
 const coupon=wrap(rect(0,0,512,512,'#fff')+rect(0,0,256,256,e[4])+text('05%',20,112,85,e[2])+text('PLAY FOR',22,171,27,e[2])+text('PERKS',22,217,36,e[2]));
 inputs.push({input:await sharp(Buffer.from(coupon)).png().toBuffer(),left:512,top:512});
 inputs.push(...swatches);
 await sharp({create:{width:1024,height:1024,channels:4,background:'#fff'}}).composite(inputs).webp({lossless:true,effort:6}).toFile(`public/campaign/arcade-entries/${e[0]}.webp`);
}
console.log('Baked six lossless atlases: fronts + coupons + six baked material swatches. All housing and depth are real geometry.');
