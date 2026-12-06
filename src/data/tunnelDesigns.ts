import { CAMPAIGN_EDITIONS } from './campaign';
import { SegmentPalette, SurfaceRole } from '../types/experience';
export const TUNNEL_DESIGNS = [
  {id:'original',number:'01',label:'Original',description:'Diseño y paletas originales'},
  {id:'campaign',number:'02',label:'Nuevo',description:'Dirección de arte de la colección'},
  {id:'original-palette',number:'03',label:'Original · nueva paleta',description:'Misma gráfica, colores de cada zapatilla'},
  {id:'campaign-framed',number:'04',label:'Nuevo · líneas y bloques',description:'Nueva gráfica con la estructura del original'},
] as const;
export type TunnelDesign = typeof TUNNEL_DESIGNS[number]['id'];
export const isCampaignDesign=(design:TunnelDesign)=>design==='campaign'||design==='campaign-framed';
/** Palette changes only: original typography, coordinates, shapes and spacing stay intact. */
export function collectionPalette(index:number,role:SurfaceRole):SegmentPalette {
  const e=CAMPAIGN_EDITIONS[index];
  const primary=role==='floor'?e.floor:role==='ceiling'?e.ceiling:e.wall;
  return {primaryBg:primary,secondaryBg:role==='left'||role==='right'?e.ink:e.wall,
    accentRed:e.accent,accentYellow:e.canopy,inkLight:primary,inkDark:e.ink,divider:e.ink};
}
export function structurePalette(index:number):SegmentPalette {
  const e=CAMPAIGN_EDITIONS[index];
  const panels=[e.accent,e.canopy,e.canopy,e.accent,e.accent,e.floor];
  return {primaryBg:e.wall,secondaryBg:panels[index],accentRed:e.accent,accentYellow:e.ink,inkLight:e.ink,inkDark:e.wall,divider:e.ink};
}
