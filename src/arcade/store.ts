import { useSyncExternalStore } from "react";
type CameraState = { currentZ: number; targetZ: number; velocityZ: number };
let snapshot = { index: null as number | null, soundEnabled: true };
const listeners = new Set<() => void>();
let camera: CameraState | null = null,
  saved: CameraState | null = null;
function update(patch: Partial<typeof snapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((fn) => fn());
}
export const arcade = {
  get: () => snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  open(index: number, state: CameraState) {
    if (snapshot.index !== null || index < 0 || index > 5) return;
    camera = state;
    saved = { ...state };
    window.dispatchEvent(new Event("kampus:interaction-click"));
    update({ index });
    window.dispatchEvent(new Event("kampus:arcade-open"));
  },
  close() {
    if (camera && saved) Object.assign(camera, saved);
    camera = null;
    saved = null;
    update({ index: null });
    window.dispatchEvent(new Event("kampus:arcade-close"));
  },
  sound(enabled: boolean) {
    if (snapshot.soundEnabled !== enabled) update({ soundEnabled: enabled });
  },
};
export function useArcade() {
  return useSyncExternalStore(arcade.subscribe, arcade.get);
}
