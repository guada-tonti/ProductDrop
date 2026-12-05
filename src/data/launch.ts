/** Presentation values only; connect inventory and waitlist services before a live sale. */
export const LAUNCH_CONFIG = {
  collectionName: 'IC26 DROP', productName: 'ORBIT 60', productId: 'retro-space-sneaker',
  launchAt: null as string | null,
  demoCountdownSeconds: 3 * 86400 + 2 * 3600 + 24 * 60 + 30,
  stock: { remaining: 24, total: 100 }, shutterDurationMs: 1200,
};
export type LaunchState = 'CLOSED' | 'OPEN';
export const teaserCamera = (width: number): [number, number, number] =>
  width <= 900 ? [0, -0.4, -3.5] : [0, 0, -3.5];
export function countdownAt(date: string | null, now: number) {
  if (!date || !Number.isFinite(Date.parse(date))) return null;
  const seconds = Math.max(0, Math.floor((Date.parse(date) - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}
export function stockLabel(remaining: number, total: number) {
  return `STOCK ${String(Math.max(0, Math.min(remaining, total))).padStart(3, '0')} / ${String(total).padStart(3, '0')}`;
}

/** Navigation stops for the collection; the remaining models will be added later. */
export const COLLECTION_NAV = [
  { name: 'CRUISER 50', cameraZ: 0 },
  { name: 'ORBIT 60', cameraZ: -3.5 },
  { name: 'GROOVE 70', cameraZ: -23 },
  { name: 'VOLT 80', cameraZ: -47 },
  { name: 'REBEL 90', cameraZ: -71 },
  { name: 'CYBER 00', cameraZ: -93.5 },
] as const;
