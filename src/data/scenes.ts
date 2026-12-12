import { COLLECTION_NAV } from './launch';
import { TunnelObjectConfig, TunnelSegmentConfig } from '../types/experience';

export const TUNNEL_WIDTH = 10.4;
export const TUNNEL_HEIGHT = 6.4;

export const CAMERA_START_Z = 0;
// Stop seven units before the final TV so the station remains in view.
export const CAMERA_END_Z = COLLECTION_NAV[5].cameraZ - 16;

export const PALETTE = {
  deepBlue: '#0B1E46',
  royalBlue: '#143884',
  cream: '#F3EDE0',
  brightCream: '#FAF6EC',
  red: '#D42929',
  yellow: '#F2B705',
  ink: '#10141C',
  slate: '#202B40',
} as const;

const AREA_STYLES = [
  { background: '#f3ede0', secondary: '#0b1e46', accent: '#c9342c', detail: '#e9b940', light: '#ffffff', subtitle: 'CLASSIC MOTION / 1950s' },
  { background: '#f3ede0', secondary: '#153b61', accent: '#ed611f', detail: '#68b6d5', light: '#fff9ee', subtitle: 'SPACE AGE / 1960s' },
  { background: '#edb644', secondary: '#74332d', accent: '#d85a2b', detail: '#f3dfb5', light: '#fff6df', subtitle: 'RHYTHM & FREEDOM / 1970s' },
  { background: '#142544', secondary: '#f3ede0', accent: '#f14865', detail: '#5ad2d6', light: '#f2f6ff', subtitle: 'ELECTRIC ENERGY / 1980s' },
  { background: '#e9e4d9', secondary: '#182031', accent: '#ce3232', detail: '#e6c34b', light: '#ffffff', subtitle: 'STREET ATTITUDE / 1990s' },
  { background: '#101e35', secondary: '#e5f4ee', accent: '#c8f04b', detail: '#81c6db', light: '#eefaff', subtitle: 'DIGITAL FRONTIER / 2000s' },
];

export const TUNNEL_SEGMENTS: TunnelSegmentConfig[] = COLLECTION_NAV.map((area, index) => {
  const style = AREA_STYLES[index];
  return {
    id: area.id, index, chapterCode: String(index + 1).padStart(2, '0'),
    title: area.name, subtitle: style.subtitle, themeKey: 'collection',
    zStart: area.zStart, length: area.length,
    palette: { primaryBg: style.background, secondaryBg: style.secondary,
      accentRed: style.accent, accentYellow: style.detail,
      inkLight: style.background, inkDark: style.secondary, divider: style.detail },
    ambientColor: style.light,
  };
});

export const TUNNEL_OBJECTS: TunnelObjectConfig[] = [
  {
    id: 'retro-space-sneaker', segmentId: 'orbit-60', assetKind: 'retro-sneaker',
    modelUrl: `${import.meta.env.BASE_URL}models/retro-space-sneaker.glb`,
    imageUrl: `${import.meta.env.BASE_URL}campaign/products/orbit-60.webp`,
    name: 'ORBIT 60', shortTag: 'IC26 DROP · ORBIT 60', year: '60s',
    category: 'DISEÑO / RETRO ESPACIAL',
    description: 'Una zapatilla inspirada en la era espacial de los años 60: cuero crema, paneles celestes y amarillos, y un arco naranja que recorre los laterales.',
    culturalNote: 'Estrellas azul noche, detalles metálicos y suela naranja completan una silueta retrofuturista. Arrastrá para explorar su volumen desde todos los ángulos.',
    specs: [
      { label: 'PALETA', value: 'Crema · Celeste · Amarillo · Naranja' },
      { label: 'INSPIRACIÓN', value: 'Era espacial de los años 60' },
      { label: 'DETALLES', value: 'Cordones crema · Estrella · Aletas cromadas' },
    ],
    position: [0, 0, COLLECTION_NAV[1].cameraZ - 7], rotation: [0.28, 0.55, 0.18], scale: 2.028,
    inspectScale: 0.9, inspectDistance: 3.8, inspectRotation: [0.28, 0.55, 0.18],
    inspectOffset: [-0.55, 0.05, 0], accentColor: '#f56818',
  },
];

export function getSegmentAtZ(z: number): TunnelSegmentConfig {
  for (const seg of TUNNEL_SEGMENTS) {
    const zEnd = seg.zStart - seg.length;
    if (z <= seg.zStart && z > zEnd) {
      return seg;
    }
  }
  if (z > TUNNEL_SEGMENTS[0].zStart) {
    return TUNNEL_SEGMENTS[0];
  }
  return TUNNEL_SEGMENTS[TUNNEL_SEGMENTS.length - 1];
}

