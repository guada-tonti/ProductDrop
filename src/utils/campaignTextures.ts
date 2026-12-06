import * as THREE from 'three';
import { drawTunnelStructure } from './tunnelStructure';
import { structurePalette } from '../data/tunnelDesigns';
import { EditionStock } from '../data/campaignStock';
import { CAMPAIGN_EDITIONS, CampaignEdition, editionStock } from '../data/campaign';
import { TunnelSegmentConfig, SurfaceRole } from '../types/experience';

// World-unit drawing keeps the typography aligned on the actual 36m surfaces.
// Texture generation runs on art-direction/data changes only, never inside useFrame.
function texture(width:number,height:number,worldWidth:number,worldHeight:number,draw:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d')!;c.scale(width/worldWidth,height/worldHeight);draw(c);
  const result=new THREE.CanvasTexture(canvas);result.colorSpace=THREE.SRGBColorSpace;
  result.anisotropy=16;return result;
}
function text(c:CanvasRenderingContext2D,value:string,x:number,y:number,w:number,h:number,family='Antonio') {
  c.save();c.font=`400 100px "${family}"`;
  const m=c.measureText(value);const ascent=m.actualBoundingBoxAscent || 80, descent=m.actualBoundingBoxDescent || 0;
  c.translate(x,y);c.scale(w/m.width,h/(ascent+descent));c.fillText(value,0,ascent);c.restore();
}
function motif(c:CanvasRenderingContext2D,e:CampaignEdition,x:number,y:number,w:number,h:number) {
  c.save();c.translate(x,y);c.strokeStyle=e.ink;c.fillStyle=e.ink;c.lineWidth=.025;
  switch(e.id) {
    case 'cruiser-50':
      for(let row=0;row<2;row++)for(let col=0;col<20;col++)if((row+col)%2===0)c.fillRect(col*w/20,row*h/2,w/20,h/2);
      break;
    case 'orbit-60':
      c.beginPath();c.ellipse(w/2,h/2,w*.44,h*.3,-.15,0,Math.PI*2);c.stroke();
      c.beginPath();c.moveTo(w*.5,0);c.lineTo(w*.5,h);c.moveTo(w*.42,h*.5);c.lineTo(w*.58,h*.5);c.stroke();break;
    case 'groove-70':
      [e.ink,e.accent,e.floor].forEach((color,i)=>{c.strokeStyle=color;c.lineWidth=.18;c.beginPath();c.moveTo(0,h*(.2+i*.23));c.bezierCurveTo(w*.3,-h*.2,w*.6,h*1.2,w,h*(.2+i*.23));c.stroke();});break;
    case 'volt-80':
      c.beginPath();c.moveTo(w*.57,0);c.lineTo(w*.3,h*.58);c.lineTo(w*.52,h*.5);c.lineTo(w*.42,h);c.lineTo(w*.75,h*.3);c.lineTo(w*.52,h*.37);c.closePath();c.fill();break;
    case 'rebel-90':
      c.strokeRect(0,0,w,h);c.beginPath();c.ellipse(w/2,h/2,w*.19,h*.46,0,0,Math.PI*2);c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();break;
    case 'cyber-00':
      c.beginPath();c.ellipse(w/2,h/2,w*.47,h*.35,0,0,Math.PI*2);c.stroke();
      for(let i=0;i<12;i++)c.fillRect(w*(.15+i*.06),h*.46,w*.045,h*.12);break;
  } c.restore();
}
function drawWall(c:CanvasRenderingContext2D,segment:TunnelSegmentConfig,role:'left'|'right',stock:EditionStock,structure=false) {
  const e=CAMPAIGN_EDITIONS[segment.index];
    c.fillStyle=e.wall;c.fillRect(0,0,segment.length,6.4);
    if(structure)drawTunnelStructure(c,segment.length,6.4,role,structurePalette(segment.index));
    c.fillStyle=e.ink;
    if(role==='left') {
      // Nearest letter starts 5.5m ahead of the arrival camera, fully inside its frustum.
      text(c,e.name,5.5,.42,10.8,2.9);

      [{label:'SOLD',value:stock.sold,ratio:stock.soldRatio,x:7.1},{label:'LEFT',value:stock.left,ratio:stock.leftRatio,x:9.5}].forEach(item=>{
        const barHeight=2.6*item.ratio;
        const barTop=6.4-barHeight;
        text(c,item.label,item.x,barTop-1.45,.8,.32);text(c,String(item.value).padStart(2,'0'),item.x,barTop-1,.85,.78);
        c.fillRect(item.x,6.4-barHeight,1.3,barHeight);
      });
      // A second, quieter editorial spread appears further into each area.
      text(c,e.secondary[0],25,4.6,9.5,.75,'Bowlby One SC');
      motif(c,e,26,1.3,7,1.1);
    } else {
      const x=segment.length-17.1,w=11.6,top=.65,lineHeight=1.38;
      e.lines.forEach((line,i)=>{
        // Keep a shared type size; short lines do not stretch to match long ones.
        c.font='400 100px "Bowlby One SC"';
        const max=Math.max(...e.lines.map(l=>c.measureText(l).width));
        text(c,line,x,top+i*lineHeight,w*c.measureText(line).width/max,1.17,'Bowlby One SC');
      });
      text(c,e.secondary[1],2.7,4.3,10,1.05,'Antonio');
      motif(c,e,4.5,.8,6,1.7);
    }
}
function wall(segment:TunnelSegmentConfig,role:'left'|'right',structure=false) {
  const e=CAMPAIGN_EDITIONS[segment.index], stock=editionStock(e.total,e.sold);
  const result=texture(3072,640,segment.length,6.4,c=>drawWall(c,segment,role,stock,structure));
  result.userData.structure=structure;
  result.userData.stockVersion=`${stock.total}/${stock.sold}`;
  return result;
}
/** Retains the same texture and GPU allocation; upload only when stock changes. */
export function updateStockTexture(target:THREE.CanvasTexture,segment:TunnelSegmentConfig,stock:EditionStock) {
  const key=`${stock.total}/${stock.sold}`;
  if(target.userData.stockVersion===key)return;
  const canvas=target.image as HTMLCanvasElement,c=canvas.getContext('2d')!;
  c.setTransform(canvas.width/segment.length,0,0,canvas.height/6.4,0,0);
  drawWall(c,segment,'left',stock,Boolean(target.userData.structure));target.userData.stockVersion=key;target.needsUpdate=true;
}
function horizontal(segment:TunnelSegmentConfig,role:SurfaceRole,structure=false) {
  const e=CAMPAIGN_EDITIONS[segment.index],floor=role==='floor';
  return texture(512,2048,10.4,segment.length,c=>{
    c.fillStyle=floor?e.floor:e.ceiling;c.fillRect(0,0,10.4,segment.length);
    // Floor's near end is the bottom of its texture; ceiling's is the top.
    if(floor){
      c.translate(0,segment.length);c.scale(1,-1);
      // Same floor band as the original: x 8–92%, texture y 72–81%.
      // In near-to-far world coordinates that is depth 19–28% of the section.
      c.fillStyle=e.accent;c.fillRect(10.4*.08,segment.length*.19,10.4*.84,segment.length*.09);
    }
    if(!floor){c.fillStyle=e.canopy;c.fillRect(0,8.5,10.4,13.5);}
    if(structure){
      c.save();if(floor){c.scale(1,-1);c.translate(0,-segment.length);}
      drawTunnelStructure(c,10.4,segment.length,role,structurePalette(segment.index));c.restore();
    }
    // Let the hero shot breathe; motifs live in the transition to the next model.
    c.fillStyle=e.ink;
    if(floor){c.save();c.translate(0,29);c.scale(1,-1);text(c,e.secondary[0],1,0,8.4,.85);c.restore();}
    else motif(c,e,2,26,6.4,2.5);
  });
}
export function createCampaignTextures(segment:TunnelSegmentConfig,structure=false) {
  return {left:wall(segment,'left',structure),right:wall(segment,'right',structure),floor:horizontal(segment,'floor',structure),ceiling:horizontal(segment,'ceiling',structure)};
}
