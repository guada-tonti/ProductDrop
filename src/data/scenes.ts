import { TunnelObjectConfig, TunnelSegmentConfig } from '../types/experience';

export const TUNNEL_WIDTH = 10.4;
export const TUNNEL_HEIGHT = 6.4;

export const CAMERA_START_Z = 0;
export const CAMERA_END_Z = -93.5;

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

export const TUNNEL_SEGMENTS: TunnelSegmentConfig[] = [
  {
    id: 'entrada',
    index: 0,
    chapterCode: '00',
    title: 'ENTRADA',
    subtitle: 'Buenos Aires · 1990—1999',
    themeKey: 'entrada',
    zStart: -4.5,
    length: 21,
    palette: {
      primaryBg: PALETTE.deepBlue,
      secondaryBg: PALETTE.cream,
      accentRed: PALETTE.red,
      accentYellow: PALETTE.yellow,
      inkLight: PALETTE.brightCream,
      inkDark: PALETTE.ink,
      divider: PALETTE.yellow,
    },
    ambientColor: '#ffffff',
  },
  {
    id: 'moverse',
    index: 1,
    chapterCode: '01',
    title: 'MOVERSE',
    subtitle: 'Guía T · Colectivos · Subte',
    themeKey: 'moverse',
    zStart: -25.5,
    length: 24,
    palette: {
      primaryBg: PALETTE.cream,
      secondaryBg: PALETTE.deepBlue,
      accentRed: PALETTE.red,
      accentYellow: PALETTE.yellow,
      inkLight: PALETTE.brightCream,
      inkDark: PALETTE.deepBlue,
      divider: PALETTE.red,
    },
    ambientColor: '#fff9ee',
  },
  {
    id: 'comunicarse',
    index: 2,
    chapterCode: '02',
    title: 'COMUNICARSE',
    subtitle: 'Locutorios · Cabinas · Fichas',
    themeKey: 'comunicarse',
    zStart: -49.5,
    length: 24,
    palette: {
      primaryBg: PALETTE.royalBlue,
      secondaryBg: PALETTE.yellow,
      accentRed: PALETTE.red,
      accentYellow: PALETTE.yellow,
      inkLight: PALETTE.cream,
      inkDark: PALETTE.ink,
      divider: PALETTE.cream,
    },
    ambientColor: '#f5f8ff',
  },
  {
    id: 'conectarse',
    index: 3,
    chapterCode: '03',
    title: 'CONECTARSE',
    subtitle: 'Monitores CRT · Disquetes · Dial-Up',
    themeKey: 'conectarse',
    zStart: -73.5,
    length: 24,
    palette: {
      primaryBg: '#09152E',
      secondaryBg: PALETTE.cream,
      accentRed: PALETTE.red,
      accentYellow: PALETTE.yellow,
      inkLight: PALETTE.cream,
      inkDark: PALETTE.ink,
      divider: PALETTE.red,
    },
    ambientColor: '#eef4ff',
  },
  {
    id: 'cierre',
    index: 4,
    chapterCode: '04',
    title: 'CONTINUARÁ',
    subtitle: 'Videoclub · Cassette · Walkman',
    themeKey: 'cierre',
    zStart: -97.5,
    length: 18,
    palette: {
      primaryBg: PALETTE.red,
      secondaryBg: PALETTE.deepBlue,
      accentRed: PALETTE.red,
      accentYellow: PALETTE.yellow,
      inkLight: PALETTE.cream,
      inkDark: PALETTE.ink,
      divider: PALETTE.yellow,
    },
    ambientColor: '#fff6f0',
  },
];

export const TUNNEL_OBJECTS: TunnelObjectConfig[] = [
  {
    id: 'retro-space-sneaker', segmentId: 'moverse', assetKind: 'retro-sneaker',
    modelUrl: `${import.meta.env.BASE_URL}models/retro-space-sneaker.glb`,
    name: 'Zapatilla Retro Espacial', shortTag: 'RETRO SPACE · 60s', year: '60s',
    category: 'DISEÑO / RETRO ESPACIAL',
    description: 'Una zapatilla inspirada en la era espacial de los años 60: cuero crema, paneles celestes y amarillos, y un arco naranja que recorre los laterales.',
    culturalNote: 'Estrellas azul noche, detalles metálicos y suela naranja completan una silueta retrofuturista. Arrastrá para explorar su volumen desde todos los ángulos.',
    specs: [
      { label: 'PALETA', value: 'Crema · Celeste · Amarillo · Naranja' },
      { label: 'INSPIRACIÓN', value: 'Era espacial de los años 60' },
      { label: 'DETALLES', value: 'Cordones crema · Estrella · Aletas cromadas' },
    ],
    position: [0, 0, -30], rotation: [0.28, 0.55, 0.18], scale: 2.028,
    inspectScale: 0.9, inspectDistance: 3.8, inspectRotation: [0.28, 0.55, 0.18],
    inspectOffset: [-0.55, 0.05, 0], accentColor: '#f56818',
  },
];

export function getSegmentAtZ(z: number): TunnelSegmentConfig {
  for (const seg of TUNNEL_SEGMENTS) {
    const zEnd = seg.zStart - seg.length;
    if (z <= seg.zStart + 5 && z >= zEnd) {
      return seg;
    }
  }
  if (z > TUNNEL_SEGMENTS[0].zStart) {
    return TUNNEL_SEGMENTS[0];
  }
  return TUNNEL_SEGMENTS[TUNNEL_SEGMENTS.length - 1];
}

