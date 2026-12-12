import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { arcade, useArcade } from "./store";
import "./arcade.css";
const ArcadeOverlay = lazy(() => import("./ArcadeOverlay"));

export function ArcadeGate() {
  const { index } = useArcade();
  if (index === null) return null;
  return <ArcadePresentation key={index} index={index} />;
}

function ArcadePresentation({ index }: { index: number }) {
  const [desktop, setDesktop] = useState(() => matchMedia("(min-width: 901px)").matches);
  const [fullscreen, setFullscreen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const openedAt = useRef(performance.now());
  const modal = desktop && !fullscreen;
  useEffect(() => {
    const media = matchMedia("(min-width: 901px)");
    const change = () => setDesktop(media.matches);
    media.addEventListener("change", change);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => {
      media.removeEventListener("change", change);
      document.body.style.overflow = previousOverflow;
      cancelAnimationFrame(frame);
      clearTimeout(timer.current);
    };
  }, []);
  const close = () => {
    if (closing) return;
    setClosing(true);
    setVisible(false);
    // Keep the exclusive render lock until the exit transition has finished.
    timer.current = setTimeout(() => arcade.close(), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220);
  };
  return (
    <div className={`arcade-shell ${modal ? "is-modal" : "is-fullscreen"} ${visible ? "is-visible" : ""} ${closing ? "is-closing" : ""}`}
      data-presentation={modal ? "modal" : "fullscreen"}
      onClickCapture={(e) => { if (e.detail > 0 && performance.now() - openedAt.current < 180) { e.preventDefault(); e.stopPropagation(); } }}
      onWheel={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()}>
      <Suspense fallback={<div className="arcade arcade-loading-shell" role="dialog" aria-modal="true" aria-label="Opening arcade"><div>OPENING THE KAMPUS ARCADE…<br /><button onClick={close}>BACK TO DROP</button></div></div>}>
        <ArcadeOverlay index={index} onClose={close} modal={modal} canCompare={desktop} onTogglePresentation={() => setFullscreen((value) => !value)} closing={closing} />
      </Suspense>
    </div>
  );
}
