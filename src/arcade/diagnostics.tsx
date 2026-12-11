import { useSyncExternalStore } from "react";
const enabled =
  import.meta.env.DEV && new URLSearchParams(location.search).has("arcadeQA");
let tunnelFrames = 0,
  gameFrames = 0,
  instances = 0;
let snapshot = { tunnelFrames, gameFrames, instances };
const listeners = new Set<() => void>();
const publish = () => {
  snapshot = { tunnelFrames, gameFrames, instances };
  listeners.forEach((fn) => fn());
};
export const arcadeQA = {
  tunnel() {
    if (enabled) {
      tunnelFrames++;
      if (tunnelFrames % 30 === 0) publish();
    }
  },
  frame() {
    if (enabled) {
      gameFrames++;
      if (gameFrames % 30 === 0) publish();
    }
  },
  instance(delta: number) {
    if (enabled) {
      instances += delta;
      publish();
    }
  },
  flush() {
    if (enabled) publish();
  },
};
export function ArcadeDiagnostics() {
  const s = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => snapshot,
  );
  if (!enabled) return null;
  return (
    <output
      aria-label="Arcade lifecycle diagnostics"
      style={{
        position: "fixed",
        bottom: 2,
        left: 6,
        zIndex: 400,
        padding: 4,
        background: "#000",
        color: "#cffca7",
        font: "10px monospace",
        pointerEvents: "none",
      }}
    >
      QA · Tunnel frames {s.tunnelFrames} · Game frames {s.gameFrames} · Live
      games {s.instances}
    </output>
  );
}
