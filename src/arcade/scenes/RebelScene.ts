import { BaseScene } from "../BaseScene";
import type { Bridge } from "../types";
import type { Control } from "../config";
import { clamp, shotResult } from "../math";
import Phaser from "phaser";
export class RebelScene extends BaseScene {
  private phase = "ready";
  private chargedAt = 0;
  private power = 0;
  private aim = 0.5;
  private aimAt = 0;
  private firedAt = 0;
  private made = false;
  private shots = 0;
  private baskets = 0;
  private ball!: Phaser.GameObjects.Image;
  private aimError = 0;
  constructor(bridge: Bridge) {
    super("rebel", bridge);
  }
  protected build() {
    this.background();
    this.character(285, 493, 205);
    this.ball = this.prop(324, 345, "ball", 37);
    this.pose(1, 100);
  }
  protected onPress(c: Control) {
    if (c !== "action") return;
    if (this.phase === "ready") {
      this.phase = "power";
      this.chargedAt = this.elapsed;
      this.pose(2, 100);
    } else if (this.phase === "aim") {
      this.phase = "flight";
      this.firedAt = this.elapsed;
      const result = shotResult(this.power, this.aim, this.combo);
      this.made = result.made;
      this.aimError = (this.aim - 0.5) * 240 + (this.power - 0.72) * 150;
      this.shots++;
      this.pose(3, 0.25);
      this.sfx();
    }
    this.publish();
  }
  protected onRelease(c: Control) {
    if (c === "action" && this.phase === "power") {
      this.power = clamp((this.elapsed - this.chargedAt) * 0.85, 0, 1);
      this.phase = "aim";
      this.aimAt = this.elapsed;
      this.pose(1, 100);
      this.publish();
    }
  }
  protected tick(_dt: number) {
    if (this.phase === "power")
      this.power = clamp((this.elapsed - this.chargedAt) * 0.85, 0, 1);
    if (this.phase === "aim")
      this.aim =
        0.5 +
        0.48 *
          Math.sin((this.elapsed - this.aimAt) * (2.7 + this.combo * 0.13));
    if (this.phase === "flight") {
      const t = clamp((this.elapsed - this.firedAt) / 1.15, 0, 1);
      const endX = 790 + (this.made ? 0 : this.aimError || 75);
      this.ball.setPosition(
        324 + (endX - 324) * t,
        345 + (160 - 345) * t - 225 * 4 * t * (1 - t),
      );
      this.ball.rotation = t * 5;
      this.pose(4, 0.1);
      if (t === 1) {
        if (this.made) {
          this.baskets++;
          this.combo++;
          this.score += 100 + Math.min(120, this.combo * 15);
          this.message(
            this.combo > 1
              ? "BUCKET · " + this.combo + " STREAK"
              : "NOTHING BUT NET",
          );
          this.pose(5, 0.6);
          this.sfx();
        } else {
          this.combo = 0;
          this.message("NEXT SHOT IS YOURS", false);
          this.pose(6, 0.6);
          this.sfx(false);
        }
        this.phase = "recover";
        this.firedAt = this.elapsed;
      }
    } else if (this.phase === "recover" && this.elapsed - this.firedAt > 0.65) {
      this.phase = "ready";
      this.power = 0;
      this.aim = 0.5;
      this.ball.setPosition(324, 345);
      this.pose(1, 100);
    }
  }
  protected extra() {
    return {
      phase: this.phase,
      power: this.power,
      aim: this.aim,
      tolerance: Math.max(0.075, 0.15 - this.combo * 0.006),
      baskets: this.baskets,
      shots: this.shots,
    };
  }
}
