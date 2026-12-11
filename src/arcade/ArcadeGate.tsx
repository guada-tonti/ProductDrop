import { lazy, Suspense } from "react";
import { arcade, useArcade } from "./store";
const ArcadeOverlay = lazy(() => import("./ArcadeOverlay"));
export function ArcadeGate() {
  const { index } = useArcade();
  if (index === null) return null;
  return (
    <Suspense
      fallback={
        <div
          role="dialog"
          aria-modal="true"
          className="arcade-loading-shell"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 300,
            background: "#14213c",
            color: "#f7e9ce",
            display: "grid",
            placeItems: "center",
            fontFamily: "monospace",
          }}
        >
          <div>
            OPENING THE KAMPUS ARCADE…
            <br />
            <button onClick={() => arcade.close()}>BACK TO DROP</button>
          </div>
        </div>
      }
    >
      <ArcadeOverlay key={index} index={index} />
    </Suspense>
  );
}
