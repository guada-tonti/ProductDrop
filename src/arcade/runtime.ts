import { arcadeQA } from "./diagnostics";
import Phaser from "phaser";
import type { Bridge } from "./types";
import type { BaseScene } from "./BaseScene";
const loaders = {
  cruiser: () => import("./scenes/CruiserScene").then((m) => m.CruiserScene),
  orbit: () => import("./scenes/OrbitScene").then((m) => m.OrbitScene),
  groove: () => import("./scenes/GrooveScene").then((m) => m.GrooveScene),
  volt: () => import("./scenes/VoltScene").then((m) => m.VoltScene),
  rebel: () => import("./scenes/RebelScene").then((m) => m.RebelScene),
  cyber: () => import("./scenes/CyberScene").then((m) => m.CyberScene),
};
const live = new WeakSet<Phaser.Game>();
export async function createGame(parent: HTMLElement, bridge: Bridge) {
  const Scene = await loaders[bridge.config.id]();
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: 960,
    height: 540,
    backgroundColor: bridge.config.ink,
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    fps: { target: 60, limit: 60 },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    audio: { disableWebAudio: false },
    scene: new Scene(bridge),
    callbacks: {
      postBoot(game) {
        game.canvas.setAttribute(
          "aria-label",
          bridge.config.title + " game field",
        );
        game.canvas.setAttribute("role", "img");
      },
    },
  });
  live.add(game);
  arcadeQA.instance(1);
  game.events.on(Phaser.Core.Events.POST_STEP, () => arcadeQA.frame());
  const keepPaused = () => {
    if (game.isPaused) game.loop.sleep();
  };
  game.events.on(Phaser.Core.Events.VISIBLE, keepPaused);
  game.events.on(Phaser.Core.Events.FOCUS, keepPaused);
  return game;
}
export function pauseGame(game: Phaser.Game, paused: boolean) {
  if (!game.isBooted) return;
  if (paused) {
    (game.scene.getScenes(false)[0] as BaseScene | undefined)?.releaseInputs();
    game.sound.pauseAll();
    game.pause();
    game.loop.sleep();
  } else {
    game.sound.resumeAll();
    game.resume();
    game.loop.wake();
  }
}
export function destroyGame(game: Phaser.Game) {
  if (!live.has(game)) return;
  live.delete(game);
  arcadeQA.instance(-1);
  game.loop.stop();
  game.destroy(true, false);
  if (game.isBooted)
    game.step(
      performance.now(),
      0,
    ); /* Public step processes pendingDestroy before rendering, also when paused. */
}
