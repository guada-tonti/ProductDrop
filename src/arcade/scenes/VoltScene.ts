import { BaseScene } from "../BaseScene";
import type { Bridge } from "../types";
import type { Control } from "../config";
import Phaser from "phaser";
const patterns: Control[][] = [
  ["left", "right"],
  ["up", "down", "up"],
  ["right", "left", "up"],
  ["down", "right", "left"],
  ["up", "left", "down", "right"],
  ["left", "up", "right", "down"],
];
export class VoltScene extends BaseScene {
  private trick = 0;
  private step = 0;
  private deadline = 3.7;
  private jumped = -100;
  private trickUntil = 0;
  private obstacle: {
    sprite: Phaser.GameObjects.Image;
    at: number;
    hit: boolean;
  }[] = [];
  private tricks = 0;
  private track: Phaser.GameObjects.TileSprite | null = null;
  private faultUntil = 0;
  constructor(bridge: Bridge) {
    super("volt", bridge);
  }
  protected build() {
    const frame = this.textures.get("background").get();
    this.track = this.add
      .tileSprite(480, 270, 960, 540, "background")
      .setTileScale(540 / frame.height)
      .setDepth(-20);
    this.character(260, 480, 215);
    this.obstacle = [5, 10, 15, 20, 26, 32, 38, 43].map((at) => ({
      sprite: this.prop(1100, 470, "cone", 55),
      at,
      hit: false,
    }));
    this.nextTrick();
  }
  private sequence() {
    return patterns[this.trick % patterns.length];
  }
  private nextTrick() {
    this.step = 0;
    this.deadline = this.elapsed + Math.max(2.1, 3.7 - this.tricks * 0.06);
    this.publish();
  }
  protected onPress(c: Control) {
    if (c === "action") {
      if (this.elapsed - this.jumped > 0.9) {
        this.jumped = this.elapsed;
        this.pose(3, 0.8);
        this.sfx();
      }
      return;
    }
    if (this.elapsed < this.faultUntil) return;
    const sequence = this.sequence();
    if (c !== sequence[this.step]) {
      this.combo = 0;
      this.faultUntil = this.elapsed + 0.5;
      this.pose(7, 0.5);
      this.message("OFF BALANCE", false);
      this.sfx(false);
      this.trick++;
      this.nextTrick();
      return;
    }
    this.step++;
    if (this.step === sequence.length) {
      this.tricks++;
      this.combo++;
      this.score += 100 + sequence.length * 40 + Math.min(150, this.combo * 15);
      const pose = 4 + (this.trick % 3);
      this.pose(pose, 0.85);
      this.trickUntil = this.elapsed + 0.85;
      this.message(["360 SPIN", "BACKWARDS", "ONE-FOOT GLIDE"][this.trick % 3]);
      this.sfx();
      this.trick++;
      this.nextTrick();
    } else this.publish();
  }
  protected tick(_dt: number) {
    if (this.track) this.track.tilePositionX = this.elapsed * 23;
    const jumpTime = this.elapsed - this.jumped;
    const height =
      jumpTime < 0.85 ? Math.sin((jumpTime / 0.85) * Math.PI) * 135 : 0;
    this.hero.y = 480 - height;
    if (height > 0) this.pose(3, 0.1);
    else if (this.elapsed > this.trickUntil && this.elapsed > this.faultUntil)
      this.pose(1 + (Math.floor(this.elapsed * 7) % 2), 0.1);
    if (this.elapsed > this.deadline) {
      this.combo = 0;
      this.trick++;
      this.message("TRICK MISSED", false);
      this.nextTrick();
    }
    for (const o of this.obstacle) {
      o.sprite.x = 260 + (o.at - this.elapsed) * 310;
      o.sprite.setVisible(o.sprite.x > -60 && o.sprite.x < 1020);
      if (!o.hit && Math.abs(o.sprite.x - 260) < 40) {
        o.hit = true;
        if (height < 48) {
          this.combo = 0;
          this.score = Math.max(0, this.score - 60);
          this.faultUntil = this.elapsed + 0.6;
          this.pose(7, 0.6);
          this.message("WATCH THE CONES", false);
          this.sfx(false);
        } else {
          this.score += 70;
          this.message("CLEAN JUMP");
          this.sfx();
        }
      }
    }
    if (this.elapsed >= this.bridge.config.duration - 0.08)
      this.finish(true, "THAT IS HOW YOU ROLL");
  }
  protected extra() {
    return {
      sequence: this.sequence(),
      step: this.step,
      window: Math.max(0, this.deadline - this.elapsed),
      tricks: this.tricks,
    };
  }
}
