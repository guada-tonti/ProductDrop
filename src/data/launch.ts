/** Presentation values only; connect inventory and waitlist services before a live sale. */
export const LAUNCH_CONFIG = {
  collectionName: 'IC26 DROP', productName: 'ORBIT 60', productId: 'retro-space-sneaker',
  launchAt: null as string | null,
  teaserLaunchLabel: 'DEC 7, 2026,16:00 (UTC)',
  demoCountdownSeconds: 3 * 86400 + 2 * 3600 + 24 * 60 + 30,
  stock: { remaining: 24, total: 100 }, shutterDurationMs: 1200,
};
export type LaunchState = 'CLOSED' | 'OPEN';
export const teaserCamera = (width: number): [number, number, number] =>
  width <= 900 ? [0, -0.4, COLLECTION_NAV[1].cameraZ - 0.5] : [0, 0, COLLECTION_NAV[1].cameraZ - 0.5];
export function countdownAt(date: string | null, now: number) {
  if (!date || !Number.isFinite(Date.parse(date))) return null;
  const seconds = Math.max(0, Math.floor((Date.parse(date) - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}
export function stockLabel(remaining: number, total: number) {
  return `STOCK ${String(Math.max(0, Math.min(remaining, total))).padStart(3, '0')} / ${String(total).padStart(3, '0')}`;
}

/** Equal physical areas and their camera entry positions share a single layout definition. */
export const COLLECTION_AREA_LENGTH = 36;
export const COLLECTION_START_Z = -4.5;
export const COLLECTION_NAV = [
  { id: 'cruiser-50', name: 'CRUISER 50' },
  { id: 'orbit-60', name: 'ORBIT 60' },
  { id: 'groove-70', name: 'GROOVE 70' },
  { id: 'volt-80', name: 'VOLT 80' },
  { id: 'rebel-90', name: 'REBEL 90' },
  { id: 'cyber-00', name: 'CYBER 00' },
].map((item, index) => ({...item, index, length: COLLECTION_AREA_LENGTH,
  zStart: COLLECTION_START_Z - index * COLLECTION_AREA_LENGTH,
  cameraZ: COLLECTION_START_Z - index * COLLECTION_AREA_LENGTH,
}));

/** Opening shares the first navigation anchor; the scroll limit remains further back. */
export const LAUNCH_ENTRY_Z = COLLECTION_NAV[0].cameraZ;

/** Piecewise position in model intervals: every area entrance is an exact integer anchor. */
export function getNavigationPosition(z: number): number {
  const last = COLLECTION_NAV.length - 1;
  let index = 0;
  while (index < last && z < COLLECTION_NAV[index + 1].cameraZ) index++;
  const start = COLLECTION_NAV[index].cameraZ;
  const step = index < last ? start - COLLECTION_NAV[index + 1].cameraZ : COLLECTION_NAV[last - 1].cameraZ - start;
  return index + (start - z) / step;
}
