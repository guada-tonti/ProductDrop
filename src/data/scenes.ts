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
    id: 'guia-t',
    segmentId: 'moverse',
    assetKind: 'guia-t',
    name: 'Guía "T" de Bolsillo',
    shortTag: 'GUÍA "T" · 1999',
    year: '1999',
    category: '01 / MOVERSE POR BUENOS AIRES',
    description:
      'El mapa anillado e inseparable de cada guantera, cartera y mochila porteña. Antes del GPS, orientarse entre pasajes de Caballito, diagonales de Tribunales o calles del Gran Buenos Aires dependía de cruzar coordenadas alfanuméricas y revisar qué colectivo doblaba en la esquina.',
    culturalNote:
      'Editada por Editorial Betina, reunía Capital Federal, Gran Buenos Aires y aledaños con el recorrido de colectivos nacionales, provinciales y municipales, además del Atlas Rutero.',
    specs: [
      { label: 'FORMATO', value: 'Bolsillo · 11 × 16 cm' },
      { label: 'REFERENCIA', value: 'Planos 1 al 54 · Cuadrícula A–H' },
      { label: 'USO HABITUAL', value: 'Buscar altura y combinar el 60 o el 152' },
    ],
    position: [2.15, -0.35, -38.5],
    rotation: [0.16, -0.48, -0.06],
    scale: 1.0,
    inspectScale: 1.65,
    inspectDistance: 3.1,
    inspectRotation: [0.18, -0.35, 0.04],
    inspectOffset: [-0.55, 0.05, 0],
    accentColor: PALETTE.yellow,
  },
  {
    id: 'cabina-telefonica',
    segmentId: 'comunicarse',
    assetKind: 'cabina-telefonica',
    name: 'Cabina Telefónica Porteña',
    shortTag: 'CABINA TELEFÓNICA · 1993',
    year: '1993',
    category: '02 / COMUNICARSE',
    description:
      'Con su cúpula de acrílico amarillo o azul sobre las veredas de Corrientes, Santa Fe y las esquinas de barrio, reunía a quienes hacían fila con cospeles o tarjetas magnéticas para llamar a casa, confirmar una salida o hablar desde un locutorio.',
    culturalNote:
      'Tras la privatización de ENTel, Telecom y Telefónica tiñeron las calles de azul y amarillo, reemplazando gradualmente la vieja ficha metálica por tarjetas con chip.',
    specs: [
      { label: 'UBICACIÓN', value: 'Esquinas porteñas y locutorios 24 hs' },
      { label: 'MEDIO DE PAGO', value: 'Cospel metálico / Tarjeta prepaga' },
      { label: 'SONIDO CLAVE', value: 'Tono continuo y caída de ficha' },
    ],
    position: [-2.35, -1.25, -62.5],
    rotation: [0, 0.42, 0],
    scale: 1.0,
    inspectScale: 0.92,
    inspectDistance: 3.85,
    inspectRotation: [0.06, 0.45, 0],
    inspectOffset: [-0.7, -0.1, 0],
    accentColor: PALETTE.yellow,
  },
  {
    id: 'computadora-90s',
    segmentId: 'conectarse',
    assetKind: 'computadora-90s',
    name: 'Computadora PC CRT & Gabinete',
    shortTag: 'PC DESKTOP CRT · 1996',
    year: '1996',
    category: '03 / CONECTARSE',
    description:
      'Monitor de tubo curvo color crema, gabinete beige con botón "Turbo" y disquetera de 3½ pulgadas. En los escritorios de Capital Federal convivían el solitario, los trabajos en disquete y el chirrido inconfundible del módem de 56K marcando el 0610.',
    culturalNote:
      'Conectarse a internet significaba negociar con toda la familia para no levantar el tubo del teléfono fijo mientras cargaba una página línea por línea.',
    specs: [
      { label: 'PANTALLA', value: 'CRT 14" · 800 × 600 px' },
      { label: 'SOPORTE', value: 'Disquete 3.5" · 1.44 MB' },
      { label: 'CONEXIÓN', value: 'Módem Dial-Up · 0610 / 56 Kbps' },
    ],
    position: [2.1, -0.75, -86.5],
    rotation: [0.04, -0.45, 0],
    scale: 1.0,
    inspectScale: 1.25,
    inspectDistance: 3.5,
    inspectRotation: [0.14, -0.42, 0],
    inspectOffset: [-0.65, -0.05, 0],
    accentColor: PALETTE.red,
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

