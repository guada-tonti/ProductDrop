import Phaser from "phaser";
import { asset, Control } from "./config";
import type { Bridge, HUD } from "./types";
import { buildProps } from "./pixelArt";
export class BaseScene extends Phaser.Scene {
  bridge: Bridge;
  score = 0;
  combo = 0;
  elapsed = 0;
  finished = false;
  held = new Set<Control>();
  hero!: Phaser.GameObjects.Sprite;
  music: Phaser.Sound.BaseSound | null = null;
  protected flash!: Phaser.GameObjects.Text;
  private hudAt = 0;
  private poseUntil = 0;
  private lastPose = 0;
  private oscillators = new Set<OscillatorNode>();
  private musicStarted = false;
  constructor(key: string, bridge: Bridge) {
    super(key);
    this.bridge = bridge;
  }
  preload() {
    const id = this.bridge.config.id;
    this.load.image(
      "props",
      `${import.meta.env.BASE_URL}games/kampus-arcade-v1/shared/props.webp`,
    );
    this.load.image("background", asset(id, "background.webp"));
    this.load.spritesheet("character", asset(id, "character.webp"), {
      frameWidth: 256,
      frameHeight: 256,
    });
    if (id === "orbit")
      for (let i = 0; i < 4; i++)
        this.load.image("terrain-" + i, asset(id, "terrain-" + i + ".webp"));
    this.load.audio(
      "music",
      asset(id, id === "groove" ? "music.wav" : "music.m4a"),
    );
    this.load.on("loaderror", () =>
      this.bridge.error("A game asset could not load. Please retry."),
    );
  }
  create() {
    buildProps(this);
    this.music = this.sound.add("music", {
      loop: this.bridge.config.id !== "groove",
      volume: 0.26,
    });
    this.sound.mute = this.bridge.muted;
    this.music.play();
    this.flash = this.add
      .text(480, 88, "", {
        fontFamily: "monospace",
        fontSize: "25px",
        color: "#fff3d4",
        stroke: "#172938",
        strokeThickness: 5,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(100);
    this.bridge.press = (c, d) => this.inputControl(c, d);
    this.bridge.action = (name) => this.onAction(name);
    this.input.keyboard?.addCapture(["LEFT", "UP", "DOWN", "RIGHT", "SPACE"]);
    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      const c = this.mapKey(e.code);
      if (c && !e.repeat) this.inputControl(c, true);
    });
    this.input.keyboard?.on("keyup", (e: KeyboardEvent) => {
      const c = this.mapKey(e.code);
      if (c) this.inputControl(c, false);
    });
    this.events.once("destroy", () => this.releaseInputs());
    this.events.once("shutdown", () => {
      this.held.clear();
      this.music?.stop();
      this.bridge.press = undefined;
      this.bridge.action = undefined;
    });
    this.build();
    if (this.bridge.config.id === "groove" && this.sound.locked)
      this.flash.setText("TAP A CONTROL TO START");
    this.bridge.ready();
    this.publish();
  }
  protected build() {}
  protected tick(_dt: number) {}
  protected onPress(_key: Control) {}
  protected onRelease(_key: Control) {}
  protected onAction(_name: string) {}
  protected extra(): HUD["extra"] {
    return {};
  }
  mapKey(code: string): Control | null {
    return (
      (
        {
          ArrowLeft: "left",
          ArrowUp: "up",
          ArrowDown: "down",
          ArrowRight: "right",
          Space: "action",
          KeyA: "left",
          KeyD: "right",
          KeyW: "up",
        } as Record<string, Control>
      )[code] || null
    );
  }
  inputControl(c: Control, down: boolean) {
    if (this.finished) return;
    if (down) {
      if (this.held.has(c)) return;
      this.held.add(c);
      this.onPress(c);
    } else {
      this.held.delete(c);
      this.onRelease(c);
    }
  }
  releaseInputs() {
    for (const c of this.held) this.onRelease(c);
    this.held.clear();
    this.oscillators.forEach((o) => {
      try {
        o.stop();
      } catch {
        /* Already ended. */
      }
    });
    this.oscillators.clear();
  }
  update(_time: number, delta: number) {
    if (this.finished) return;
    if (this.bridge.config.id === "groove" && !this.musicStarted) {
      if (!this.music?.isPlaying) return;
      this.musicStarted = true;
      this.flash.setText("");
    }
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;
    this.tick(dt);
    if (this.elapsed >= this.bridge.config.duration && !this.finished)
      this.finish(false, "TIME IS UP");
    if (this.hero && this.elapsed > this.poseUntil && this.lastPose !== 0)
      this.pose(0);
    if (this.elapsed - this.hudAt > 0.09) {
      this.hudAt = this.elapsed;
      this.publish();
    }
  }
  background(width = 960) {
    const frame = this.textures.get("background").get();
    const scale = Math.max(width / frame.width, 540 / frame.height);
    this.add
      .image(width / 2, 270, "background")
      .setScale(scale)
      .setDepth(-20);
    if (width < 960)
      this.add
        .rectangle((960 + width) / 2, 270, 960 - width, 540, 0x231b28)
        .setDepth(-10);
  }
  character(x: number, y: number, height = 220) {
    this.hero = this.add
      .sprite(x, y, "character", 0)
      .setOrigin(0.5, 248 / 256)
      .setDisplaySize(height, height)
      .setDepth(5);
    return this.hero;
  }
  pose(frame: number, seconds = 0.2) {
    if (!this.hero) return;
    this.hero.setFrame(frame);
    this.lastPose = frame;
    this.poseUntil = this.elapsed + seconds;
  }
  message(text: string, good = true) {
    this.flash
      .setText(text)
      .setColor(good ? "#fff1ae" : "#ffb2c2")
      .setAlpha(1);
    this.tweens.killTweensOf(this.flash);
    this.tweens.add({
      targets: this.flash,
      alpha: 0,
      delay: 500,
      duration: 250,
    });
  }
  sfx(good = true) {
    const sound = this.sound as Phaser.Sound.WebAudioSoundManager;
    if (sound.mute || !sound.context) return;
    const ctx = sound.context,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = good ? "triangle" : "sawtooth";
    o.frequency.setValueAtTime(good ? 660 : 150, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(
      good ? 990 : 70,
      ctx.currentTime + 0.09,
    );
    g.gain.setValueAtTime(0.035, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    o.connect(g);
    g.connect(sound.destination);
    this.oscillators.add(o);
    o.onended = () => {
      this.oscillators.delete(o);
      o.disconnect();
      g.disconnect();
    };
    o.start();
    o.stop(ctx.currentTime + 0.13);
  }
  prop(x: number, y: number, frame: string, size = 40) {
    return this.add
      .image(x, y, "props", frame)
      .setDisplaySize(size, size)
      .setDepth(4);
  }
  finish(completed: boolean, message: string) {
    if (this.finished) return;
    this.finished = true;
    this.releaseInputs();
    this.music?.stop();
    const id = this.bridge.config.id;
    const success = completed || this.score >= this.bridge.config.thresholds[0];
    const win = {
        cruiser: 7,
        orbit: 15,
        groove: 7,
        volt: 4,
        rebel: 7,
        cyber: 7,
      },
      lose = { cruiser: 4, orbit: 14, groove: 0, volt: 7, rebel: 6, cyber: 5 };
    this.pose(success ? win[id] : lose[id], 1);
    if (success) this.sfx();
    this.time.delayedCall(650, () =>
      this.bridge.finish({
        score: Math.max(0, Math.floor(this.score)),
        completed,
        message,
      }),
    );
  }
  publish() {
    this.bridge.hud({
      score: Math.max(0, Math.floor(this.score)),
      time: Math.max(0, this.bridge.config.duration - this.elapsed),
      combo: this.combo,
      message: "",
      extra: this.extra(),
    });
  }
}
