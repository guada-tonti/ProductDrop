import { BaseScene } from "../BaseScene";
import type { Bridge } from "../types";
import type { Control } from "../config";
import { clamp } from "../math";
import Phaser from "phaser";
export class CyberScene extends BaseScene {
  private lane = 1;
  private progress = 0;
  private nextAt = 0.8;
  private serial = 0;
  private items: {
    sprite: Phaser.GameObjects.Image;
    lane: number;
    virus: boolean;
    value: number;
  }[] = [];
  private frozenUntil = 0;
  private reactingUntil = 0;
  constructor(bridge: Bridge) {
    super("cyber", bridge);
  }
  protected build() {
    this.background();
    const g = this.add.graphics().setDepth(0);
    for (let i = 0; i < 3; i++) {
      g.fillStyle(i % 2 ? 0x77cee9 : 0x465f9c, 0.13);
      g.fillRect(190 + i * 195, 0, 190, 540);
      g.lineStyle(1, 0x8be5ff, 0.4);
      g.lineBetween(190 + i * 195, 0, 190 + i * 195, 540);
    }
    this.character(480, 505, 140);
    this.add
      .text(480, 53, "CONNECTED // 56K DREAMS", {
        fontFamily: "monospace",
        fontSize: "16px",
        color: "#b1eaff",
        backgroundColor: "#172958",
        padding: { x: 10, y: 8 },
      })
      .setOrigin(0.5);
  }
  protected onPress(c: Control) {
    if (c === "left") this.changeLane(this.lane - 1);
    if (c === "right") this.changeLane(this.lane + 1);
  }
  protected onAction(n: string) {
    if (n.startsWith("lane:")) this.changeLane(Number(n.split(":")[1]));
  }
  private changeLane(n: number) {
    this.lane = clamp(n, 0, 2);
    this.pose(n < 1 ? 1 : 2, 0.18);
  }
  protected tick(dt: number) {
    this.hero.x = Phaser.Math.Linear(
      this.hero.x,
      [285, 480, 675][this.lane],
      Math.min(1, dt * 19),
    );
    if (this.elapsed >= this.nextAt) {
      const lane = (this.serial * 7 + Math.floor(this.serial / 3)) % 3,
        virus =
          this.serial % 5 === 4 || (this.serial > 12 && this.serial % 7 === 2);
      const type = virus ? "virus" : this.serial % 3 === 0 ? "cd" : "file";
      this.items.push({
        sprite: this.prop([285, 480, 675][lane], -25, type, 48),
        lane,
        virus,
        value: type === "cd" ? 12 : 8,
      });
      this.serial++;
      this.nextAt = this.elapsed + Math.max(0.4, 0.95 - this.elapsed * 0.009);
    }
    for (const item of [...this.items]) {
      item.sprite.y += dt * (125 + this.elapsed * 2.6);
      if (
        item.sprite.y > 407 &&
        item.sprite.y < 450 &&
        Math.abs(this.hero.x - item.sprite.x) < 59
      ) {
        if (item.virus) {
          this.progress = Math.max(0, this.progress - 25);
          this.frozenUntil = this.elapsed + 0.8;
          this.reactingUntil = this.elapsed + 0.5;
          this.pose(5, 0.5);
          this.combo = 0;
          this.message("VIRUS BLOCKED · RECONNECTING", false);
          this.sfx(false);
        } else if (this.elapsed >= this.frozenUntil) {
          this.progress = Math.min(100, this.progress + item.value);
          this.score += item.value * 10;
          this.combo++;
          this.pose(3, 0.3);
          this.reactingUntil = this.elapsed + 0.3;
          this.sfx();
        }
        this.removeItem(item);
      } else if (item.sprite.y > 570) this.removeItem(item);
    }
    if (this.progress === 100) {
      this.score +=
        500 + Math.floor((this.bridge.config.duration - this.elapsed) * 10);
      this.finish(true, "DOWNLOAD COMPLETE");
    }
  }
  private removeItem(item: (typeof this.items)[number]) {
    item.sprite.destroy();
    this.items = this.items.filter((i) => i !== item);
  }
  protected extra() {
    return {
      download: this.progress,
      lane: this.lane,
      connection:
        this.elapsed < this.frozenUntil ? "RECONNECTING" : "CONNECTED",
      reacting: this.elapsed < this.reactingUntil,
    };
  }
}
