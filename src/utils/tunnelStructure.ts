import { SegmentPalette, SurfaceRole } from '../types/experience';
/** Exact original panel/rule coordinates. Drawn behind campaign typography, once per texture. */
export function drawTunnelStructure(c:CanvasRenderingContext2D,worldW:number,worldH:number,role:SurfaceRole,p:SegmentPalette) {
  const wall=role==='left'||role==='right',w=wall?2048:1024,h=wall?600:2048;
  c.save();c.scale(worldW/w,worldH/h);
  const panel=(x:number,y:number,width:number,height:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
  if(wall)panel(w*.53,h*.10,w*.45,h*.80,p.secondaryBg);
  else {panel(w*.08,h*.13,w*.84,h*.15,p.secondaryBg);panel(w*.08,h*.72,w*.84,h*.09,p.accentRed);}
  panel(w*.02,h*.025,w*.96,h*.018,p.accentRed);
  panel(w*.02,h*.95,w*.96,h*.018,p.accentYellow);
  c.strokeStyle=p.divider;c.lineWidth=5;
  [[0,14,w,14],[0,h-14,w,h-14],[16,0,16,h],[w-16,0,w-16,h]].forEach(([x,y,x2,y2])=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();});
  c.restore();
}
