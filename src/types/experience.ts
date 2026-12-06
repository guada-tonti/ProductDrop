export type SurfaceRole = 'left' | 'right' | 'floor' | 'ceiling';

export type ObjectAssetKind = 'retro-sneaker' | 'product-image';

export interface SegmentPalette {
  primaryBg: string;
  secondaryBg: string;
  accentRed: string;
  accentYellow: string;
  inkLight: string;
  inkDark: string;
  divider: string;
}

export interface TunnelSegmentConfig {
  id: string;
  index: number;
  chapterCode: string;
  title: string;
  subtitle: string;
  themeKey: 'collection' | 'entrada' | 'moverse' | 'comunicarse' | 'conectarse' | 'cierre';
  zStart: number; // Closer to camera (more positive)
  length: number; // Extends toward -Z: zEnd = zStart - length
  palette: SegmentPalette;
  ambientColor: string;
}

export interface TunnelObjectConfig {
  id: string;
  segmentId: string;
  assetKind: ObjectAssetKind;
  /** Optional GLB/GLTF model path to swap in instead of the procedural 3D model */
  modelUrl?: string;
  imageUrl?: string;
  name: string;
  shortTag: string;
  year: string;
  category: string;
  description: string;
  culturalNote: string;
  specs: { label: string; value: string }[];
  /** World-space resting position inside the tunnel */
  position: [number, number, number];
  /** World-space resting Euler rotation [x, y, z] */
  rotation: [number, number, number];
  /** Scale in tunnel exploration mode */
  scale: number;
  /** Scale multiplier when inspected in the center of the screen */
  inspectScale: number;
  /** Distance in front of the camera when inspected */
  inspectDistance: number;
  /** Initial inspection tilt [x, y, z] so the hero angle faces the user immediately */
  inspectRotation: [number, number, number];
  /** Optional vertical offset in inspection view to balance with contextual HUD */
  inspectOffset?: [number, number, number];
  /** Accent color for hover tag & inspection card */
  accentColor: string;
}

