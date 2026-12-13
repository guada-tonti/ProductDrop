import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { arcade, useArcade } from "./store";
import {
  asset,
  Control,
  GAMES,
  readBest,
  REWARDS,
  rewardFor,
  saveBest,
} from "./config";
import type { Bridge, HUD, Result } from "./types";
import "./arcade.css";
type Runtime = typeof import("./runtime");
const arrows: Record<Control, string> = {
  left: "←",
  up: "↑",
  down: "↓",
  right: "→",
  action: "JUMP",
};
export default function ArcadeOverlay({ index, onClose, modal, canCompare, onTogglePresentation, closing }: {
  index: number; onClose: () => void; modal: boolean; canCompare: boolean;
  onTogglePresentation: () => void; closing: boolean;
}) {
  const config = GAMES[index],
    state = useArcade();
  const [phase, setPhase] = useState<"intro" | "playing" | "results">("intro"),
    [paused, setPaused] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [hud, setHud] = useState<HUD>({
      score: 0,
      time: config.duration,
      combo: 0,
      message: "",
    }),
    [result, setResult] = useState<Result | null>(null),
    [best, setBest] = useState(() => readBest(config.id));
  const rewardAudio = useRef<HTMLAudioElement | null>(null);
  const container = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDivElement>(null),
    game = useRef<Phaser.Game | null>(null),
    runtime = useRef<Runtime | null>(null),
    bridge = useRef<Bridge | null>(null),
    pauseRef = useRef(false),
    chromeHeight = useRef(256);
  pauseRef.current = paused;
  useEffect(() => { arcade.phase(phase); }, [phase]);
  const close = () => {
    if (game.current) {
      runtime.current?.destroyGame(game.current);
      game.current = null;
    }
    onClose();
  };
  // Fit the complete interface around a 16:9 field. Measure real chrome heights
  // rather than guessing: recipes, trick sequences and download HUDs differ.
  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!panel || !modal) {
      panel?.style.removeProperty("--arcade-fit-width");
      return;
    }
    const fit = () => {
      if (phase === "playing") chromeHeight.current = Array.from(panel.children).filter((node) => !node.classList.contains("arcade-stage-wrap"))
        .reduce((sum, node) => sum + (node as HTMLElement).offsetHeight, 0);
      const chrome = chromeHeight.current;
      const width = Math.max(1, Math.min(1120, window.innerWidth - 80, (window.innerHeight - 80 - chrome - 2) * 16 / 9));
      const value = `${Math.floor(width)}px`;
      if (panel.style.getPropertyValue("--arcade-fit-width") !== value) panel.style.setProperty("--arcade-fit-width", value);
    };
    const observer = new ResizeObserver(fit);
    Array.from(panel.children).forEach((node) => observer.observe(node));
    window.addEventListener("resize", fit);
    fit();
    return () => { observer.disconnect(); window.removeEventListener("resize", fit); };
  }, [modal, phase]);
  useEffect(() => {
    if (closing) {
      rewardAudio.current?.pause();
      if (game.current) { runtime.current?.destroyGame(game.current); game.current = null; }
    }
  }, [closing]);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Escape") {
        event.preventDefault();
        setPaused((p) => (phase === "playing" ? !p : p));
      }
      if (event.key === "Tab") {
        const nodes = Array.from(
          dialog.current?.querySelectorAll<HTMLButtonElement>(
            "button:not(:disabled)",
          ) || [],
        ).filter((n) => n.offsetParent !== null);
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    dialog.current?.querySelector<HTMLButtonElement>("[data-primary]")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus();
    };
  }, [phase]);
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) rewardAudio.current?.pause();
      if (document.hidden && phase === "playing") {
        setPaused(true);
        if (game.current) runtime.current?.pauseGame(game.current, true);
      }
    };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [phase]);
  useEffect(() => {
    if (phase !== "playing" || !container.current || closing) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    const controls: Bridge = {
      config,
      muted: !arcade.get().soundEnabled,
      hud: setHud,
      ready: () => {
        if (cancelled) return;
        setLoading(false);
        if (pauseRef.current || document.hidden) {
          setPaused(true);
          if (game.current) runtime.current?.pauseGame(game.current, true);
        }
      },
      error: (message) => {
        if (!cancelled) {
          setError(message);
          setPaused(true);
        }
      },
      finish: (r) => {
        if (cancelled) return;
        setResult(r);
        setBest(
          saveBest(config.id, r.score, rewardFor(config, r.score, r.completed)),
        );
        setPhase("results");
      },
    };
    bridge.current = controls;
    import("./runtime")
      .then(async (module) => {
        if (cancelled || !container.current) return;
        runtime.current = module;
        const created = await module.createGame(container.current, controls);
        if (cancelled) {
          module.destroyGame(created);
          return;
        }
        game.current = created;
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
          setError("The game could not start. Please try again.");
        }
      });
    return () => {
      cancelled = true;
      if (game.current) {
        runtime.current?.destroyGame(game.current);
        game.current = null;
      }
      controls.press = undefined;
      controls.action = undefined;
      bridge.current = null;
    };
  }, [phase, config, closing]);
  useEffect(() => {
    if (game.current) {
      game.current.sound.mute = !state.soundEnabled;
      runtime.current?.pauseGame(game.current, paused);
    }
  }, [paused, state.soundEnabled]);
  useEffect(() => {
    if (
      !result ||
      !rewardFor(config, result.score, result.completed) ||
      !arcade.get().soundEnabled
    )
      return;
    const clip = new Audio(
      `${import.meta.env.BASE_URL}games/kampus-arcade-v1/shared/reward.wav`,
    );
    clip.volume = 0.28;
    rewardAudio.current = clip;
    void clip.play().catch(() => {});
    return () => {
      clip.pause();
      clip.removeAttribute("src");
      clip.load();
      rewardAudio.current = null;
    };
  }, [result, config]);
  useEffect(() => {
    if (!state.soundEnabled) rewardAudio.current?.pause();
  }, [state.soundEnabled]);
  const start = () => {
    setPaused(false);
    setResult(null);
    setHud({ score: 0, time: config.duration, combo: 0, message: "" });
    setPhase("playing");
  };
  const button = (control: Control, label = arrows[control]) => (
    <button
      type="button"
      key={control}
      disabled={paused || loading}
      aria-label={
        control === "action"
          ? config.id === "rebel"
            ? "Shoot"
            : "Jump"
          : control + " control"
      }
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        bridge.current?.press?.(control, true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        bridge.current?.press?.(control, false);
      }}
      onPointerCancel={() => bridge.current?.press?.(control, false)}
      onLostPointerCapture={() => bridge.current?.press?.(control, false)}
      onKeyDown={(e) => {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          if (!e.repeat) bridge.current?.press?.(control, true);
        }
      }}
      onKeyUp={(e) => {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          bridge.current?.press?.(control, false);
        }
      }}
    >
      {label}
    </button>
  );
  const extra = hud.extra || {},
    reward = result ? rewardFor(config, result.score, result.completed) : 0;
  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={config.title}
      className={`arcade arcade-${config.id}`}
      style={
        {
          "--arcade-accent": config.accent,
          "--arcade-ink": config.ink,
        } as React.CSSProperties
      }
      data-game={config.id}
      data-phase={phase}
      data-paused={paused}
    >
      <header className="arcade-header">
        <div className="arcade-brand">
          <img
            src={`${import.meta.env.BASE_URL}brand/logo.svg`}
            alt="Kampus Footwear"
          />
          <span className="arcade-edition">HIDDEN GAMES / 0{index + 1}</span>
        </div>
        <span className="arcade-model">{config.model}</span>
        <div className="arcade-tools">
          {canCompare && <button type="button" onClick={onTogglePresentation}
            aria-label={modal ? "Compare fullscreen presentation" : "Compare modal presentation"}>
            {modal ? "FULLSCREEN ↗" : "MODAL ↙"}
          </button>}
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("kampus:request-sound", {
                  detail: !state.soundEnabled,
                }),
              )
            }
            aria-label={
              state.soundEnabled ? "Mute game sound" : "Enable game sound"
            }
          >
            {state.soundEnabled ? "SOUND ON" : "SOUND OFF"}
          </button>
          {phase === "playing" && (
            <button
              disabled={loading}
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume game" : "Pause game"}
            >
              {paused ? "RESUME" : "PAUSE"}
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className={modal ? "arcade-close" : undefined}
            aria-label="Close game and return to drop"
          >
            {modal ? <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2.5" /></svg> : "CLOSE ×"}
          </button>
        </div>
      </header>
      {phase === "intro" && (
        <section className="arcade-intro">
          <img
            className="arcade-backdrop"
            src={asset(config.id, "background.webp")}
            alt=""
          />
          <div className="arcade-intro-copy">
            <p className="arcade-eyebrow">PLAY FOR PERKS. WIN A {config.model.replace(/\s+/g, "")} DISCOUNT</p>
            <h1>{config.title}</h1>
            <p className="arcade-tagline">{config.tagline}</p>
            <p className="arcade-description">{config.description}</p>
            <p className="arcade-controls-copy arcade-intro-mobile-controls">{config.controls}</p>
            <button data-primary className="arcade-primary" onClick={start}>
              START GAME <span>↗</span>
            </button>
            <p className="arcade-best">
              PERSONAL BEST {best.score.toLocaleString()} /{" "}
              {best.reward
                ? REWARDS[best.reward - 1].name.toUpperCase() +
                  " " +
                  REWARDS[best.reward - 1].discount +
                  "% OFF"
                : "NO REWARD YET"}
            </p>
          </div>
          <div className="arcade-intro-character">
            <span className="arcade-character-halo" />
            <img
              src={asset(config.id, "portrait.webp")}
              alt={
                config.model + " game character wearing the collection sneakers"
              }
            />
            <span className="arcade-character-label arcade-character-controls">
              {config.controls}
            </span>
          </div>
          <div className="arcade-reward-strip">
            <span>YOUR SKILLS. YOUR PERKS.</span>
            {REWARDS.map((r, rank) => (
              <span key={r.name} className="arcade-reward-tier">
                <span>{r.name.toUpperCase()} <strong>{r.discount}% OFF</strong></span>
                <span className="arcade-reward-score">
                  {config.thresholds[rank].toLocaleString("en-US")}
                  {rank < REWARDS.length - 1
                    ? `–${(config.thresholds[rank + 1] - 1).toLocaleString("en-US")}`
                    : "+"} PTS
                </span>
                {rank > 0 && ["orbit", "cyber"].includes(config.id) && (
                  <span className="arcade-reward-condition">+ COMPLETE THE LEVEL</span>
                )}
              </span>
            ))}
          </div>
        </section>
      )}
      {phase === "playing" && (
        <>
          <div className="arcade-hud">
            <div>
              <span>SCORE</span>
              <strong>{hud.score.toString().padStart(5, "0")}</strong>
            </div>
            <div>
              <span>
                {config.id === "cyber"
                  ? "DOWNLOAD"
                  : config.id === "orbit"
                    ? "STARS / LIVES"
                    : "COMBO"}
              </span>
              <strong>
                {config.id === "cyber"
                  ? `${extra.download || 0}%`
                  : config.id === "orbit"
                    ? `${extra.stars || 0} / ${extra.lives ?? 3}`
                    : `×${hud.combo}`}
              </strong>
            </div>
            <div>
              <span>TIME</span>
              <strong>
                {Math.ceil(hud.time).toString().padStart(2, "0")}s
              </strong>
            </div>
          </div>
          {config.id === "cyber" && (
            <div className="arcade-download">
              <span>
                ACTIVE DOWNLOAD · {String(extra.connection || "CONNECTED")}
              </span>
              <div
                role="progressbar"
                aria-label="Download progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Number(extra.download || 0)}
              >
                <i style={{ width: Number(extra.download || 0) + "%" }} />
              </div>
            </div>
          )}
          {config.id === "volt" && (
            <div className="arcade-trick">
              <span>TRICK SEQUENCE</span>
              <strong>
                {((extra.sequence as Control[]) || []).map((c, i) => (
                  <b className={i < Number(extra.step) ? "done" : ""} key={i}>
                    {arrows[c]}
                  </b>
                ))}
              </strong>
              <span>{Number(extra.window || 0).toFixed(1)}s</span>
            </div>
          )}
          {config.id === "rebel" && (
            <div className="arcade-shoot-meter">
              <span>
                {extra.phase === "power"
                  ? "RELEASE IN THE ZONE"
                  : extra.phase === "aim"
                    ? "PRESS TO LOCK YOUR AIM"
                    : extra.phase === "flight"
                      ? "SHOT IN FLIGHT"
                      : "HOLD TO CHARGE POWER"}
              </span>
              {(["power", "aim"] as const).map((meter) => (
                <div
                  className="arcade-meter"
                  key={meter}
                  aria-label={meter + " indicator"}
                >
                  <span
                    style={{
                      left: `${((meter === "power" ? 0.72 : 0.5) - Number(extra.tolerance || 0.15)) * 100}%`,
                      width: Number(extra.tolerance || 0.15) * 200 + "%",
                    }}
                  />
                  <i style={{ left: Number(extra[meter] || 0) * 100 + "%" }} />
                  <small>{meter.toUpperCase()}</small>
                </div>
              ))}
            </div>
          )}
          <div className="arcade-stage-wrap">
            <div
              ref={container}
              className="arcade-stage"
              data-tunnel-render="suspended"
            />
            {loading && (
              <div className="arcade-stage-cover" role="status">
                LOADING YOUR DECADE…
              </div>
            )}
            {config.id === "cruiser" && !loading && (
              <div className="arcade-ticket">
                <span>ORDER #{Number(extra.orders || 0) + 1}</span>
                <strong>
                  {Object.values((extra.order as Record<string, string>) || {})
                    .filter((v) => v !== "none")
                    .join(" / ")
                    .toUpperCase()}
                </strong>
                <small>Match all ingredients, then serve.</small>
              </div>
            )}
            {paused && !loading && (
              <div className="arcade-stage-cover">
                <p className="arcade-eyebrow">TAKE A BREATHER</p>
                <h2>PAUSED</h2>
                <button
                  data-primary
                  className="arcade-primary"
                  onClick={() => setPaused(false)}
                >
                  RESUME GAME
                </button>
                <button className="arcade-secondary" onClick={close}>
                  BACK TO DROP
                </button>
              </div>
            )}
            {error && (
              <div className="arcade-stage-cover" role="alert">
                <p>{error}</p>
                <button
                  className="arcade-primary"
                  onClick={() => {
                    setPhase("intro");
                    setError("");
                  }}
                >
                  TRY AGAIN
                </button>
                <button onClick={close}>BACK TO DROP</button>
              </div>
            )}
          </div>
          <div className="arcade-inputs">
            {config.id === "cruiser" ? (
              <div className="arcade-ingredients">
                {Object.entries({
                  cup: ["classic", "tall"],
                  base: ["milk", "oat"],
                  flavour: ["berry", "chocolate", "vanilla"],
                  topping: ["none", "cream", "cherry"],
                }).map(([category, values]) => (
                  <div className="arcade-ingredient-group" key={category}>
                    <span>{category.toUpperCase()}</span>
                    {values.map((v) => (
                      <button
                        disabled={paused || loading || Boolean(extra.busy)}
                        aria-pressed={
                          ((extra.selected as Record<string, string>) || {})[
                            category
                          ] === v
                        }
                        key={v}
                        onClick={() =>
                          bridge.current?.action?.(category + ":" + v)
                        }
                      >
                        {v.toUpperCase()}
                      </button>
                    ))}
                  </div>
                ))}
                <button
                  disabled={paused || loading || Boolean(extra.busy)}
                  className="arcade-serve"
                  onClick={() => bridge.current?.action?.("serve")}
                >
                  SERVE ↗
                </button>
                <button
                  disabled={paused || loading}
                  onClick={() => bridge.current?.action?.("clear")}
                >
                  CLEAR
                </button>
              </div>
            ) : config.id === "rebel" ? (
              <div className="arcade-pad">
                {button("action", "HOLD / RELEASE / SHOOT")}
              </div>
            ) : config.id === "cyber" ? (
              <div className="arcade-pad arcade-lanes">
                {[0, 1, 2].map((n) => (
                  <button
                    disabled={paused || loading}
                    key={n}
                    aria-label={"Move to lane " + (n + 1)}
                    aria-pressed={Number(extra.lane) === n}
                    onClick={() => bridge.current?.action?.("lane:" + n)}
                  >
                    LANE 0{n + 1}
                  </button>
                ))}
              </div>
            ) : (
              <div className="arcade-pad">
                {(config.id === "groove"
                  ? ["left", "up", "down", "right"]
                  : config.id === "volt"
                    ? ["left", "up", "down", "right", "action"]
                    : (["left", "right", "action"] as Control[])
                ).map((c) => button(c as Control))}
                <span>{config.controls}</span>
              </div>
            )}
          </div>
        </>
      )}
      {phase === "results" && result && (
        <section className="arcade-results">
          <div>
            <p className="arcade-eyebrow">{config.model} / FINAL SCORE</p>
            <h1>{result.score.toLocaleString()}</h1>
            <h2>{result.message}</h2>
            <p>PERSONAL BEST {best.score.toLocaleString()}</p>
            <div className={`arcade-prize ${reward ? "is-unlocked" : ""}`}>
              <span>{reward ? "REWARD UNLOCKED" : "KEEP PLAYING"}</span>
              <strong>
                {reward
                  ? REWARDS[reward - 1].discount + "% OFF"
                  : "ONE MORE TRY?"}
              </strong>
              <p>
                {reward
                  ? REWARDS[reward - 1].name.toUpperCase() +
                    " / VALID FOR " +
                    config.model
                  : config.goal}
              </p>
            </div>
            <p className="arcade-demo-note">
              DEMO REWARD · Saved on this device. Discounts do not stack.
              <br />
              No checkout discount or redeemable coupon is issued.
            </p>
            {best.reward > reward && (
              <p>
                YOUR BEST REWARD IS SAFE: {REWARDS[best.reward - 1].discount}%
                OFF
              </p>
            )}
            <div className="arcade-result-actions">
              <button data-primary className="arcade-primary" onClick={start}>
                PLAY AGAIN ↗
              </button>
              <button className="arcade-secondary" onClick={close}>
                BACK TO DROP
              </button>
            </div>
          </div>
          <img
            src={asset(config.id, "celebrate.webp")}
            alt={config.model + " game character"}
          />
        </section>
      )}
    </div>
  );
}
