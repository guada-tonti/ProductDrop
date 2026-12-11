import { BaseScene } from "../BaseScene";
import type { Bridge } from "../types";
import type { Control } from "../config";
import { clamp, lunarLanding } from "../math";
import Phaser from "phaser";
export class OrbitScene extends BaseScene {
  private px = 90;
  private py = 460;
  private vy = 0;
  private grounded = true;
  private coyote = 0.1;
  private jumpBuffer = 0;
  private run = 0;
  private lives = 3;
  private checkpoint = 90;
  private collected = 0;
  private platforms = [
    { x: 0, y: 460, w: 620 },
    { x: 760, y: 460, w: 500 },
    { x: 1410, y: 460, w: 590 },
    { x: 2140, y: 460, w: 460 },
    { x: 2760, y: 460, w: 600 },
    { x: 3500, y: 460, w: 860 },
    { x: 450, y: 355, w: 140 },
    { x: 1000, y: 345, w: 160 },
    { x: 1560, y: 350, w: 160 },
    { x: 1780, y: 285, w: 150 },
    { x: 2370, y: 340, w: 150 },
    { x: 2950, y: 350, w: 150 },
    { x: 3180, y: 280, w: 150 },
    { x: 3740, y: 345, w: 170 },
  ];
  private stars: {
    x: number;
    y: number;
    sprite: Phaser.GameObjects.Image;
    taken: boolean;
  }[] = [];
  constructor(bridge: Bridge) {
    super("orbit", bridge);
  }
  protected build() {
    this.background();
    this.children.list
      .filter((o) => o instanceof Phaser.GameObjects.Image)
      .forEach((o) => (o as Phaser.GameObjects.Image).setScrollFactor(0));
    this.flash.setScrollFactor(0);
    this.cameras.main.setBounds(0, 0, 4360, 540);
    for (const p of this.platforms) {
      if (p.y < 460) {
        this.add
          .image(p.x, p.y, "terrain-1")
          .setOrigin(0)
          .setDisplaySize(p.w, 45)
          .setDepth(1);
      } else {
        for (let x = p.x; x < p.x + p.w; x += 115)
          this.add
            .image(x, p.y, "terrain-0")
            .setOrigin(0)
            .setDisplaySize(Math.min(118, p.x + p.w - x), 108)
            .setDepth(1);
        this.add
          .image(p.x + p.w * 0.7, p.y + 5, "terrain-3")
          .setOrigin(0.5, 1)
          .setDisplaySize(75, 37)
          .setDepth(0);
      }
    }
    this.add
      .image(4140, 460, "terrain-2")
      .setOrigin(0.5, 1)
      .setDisplaySize(190, 210)
      .setDepth(2);
    for (let i = 0; i < 20; i++) {
      const p = this.platforms[i % this.platforms.length];
      const x = p.x + Math.min(p.w - 35, 50 + (i % 3) * 65),
        y = p.y - 60;
      this.stars.push({
        x,
        y,
        sprite: this.prop(x, y, "star", 30),
        taken: false,
      });
    }
    this.character(this.px, this.py, 115);
    this.add
      .text(4110, 310, "ORBIT 60\nLUNAR BASE", {
        fontFamily: "monospace",
        fontSize: "20px",
        backgroundColor: "#172a62",
        padding: { x: 15, y: 12 },
        color: "#fff0bc",
      })
      .setOrigin(0.5);
    const flag = this.add.graphics();
    flag.fillStyle(0xeae5ce);
    flag.fillRect(4070, 335, 5, 125);
    flag.fillRect(4075, 337, 85, 43);
    flag.fillStyle(0xf38a39);
    flag.fillRect(4110, 343, 8, 30);
    flag.fillRect(4098, 354, 32, 8);
  }
  protected onPress(c: Control) {
    if (c === "action" || c === "up") this.jumpBuffer = 0.14;
  }
  protected tick(dt: number) {
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    this.jumpBuffer -= dt;
    const direction =
      Number(this.held.has("right")) - Number(this.held.has("left"));
    this.run = direction ? this.run + dt : 0;
    const vx = direction * (this.run > 0.25 ? 275 : 175);
    this.px = clamp(this.px + vx * dt, 22, 4280);
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -525;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.sfx();
    }
    const previous = this.py;
    this.vy += 920 * dt;
    this.py += this.vy * dt;
    this.grounded = false;
    if (this.vy >= 0)
      for (const p of this.platforms)
        if (lunarLanding(previous, this.py, this.px, p)) {
          this.py = p.y;
          this.vy = 0;
          this.grounded = true;
          if (p.y === 460)
            this.checkpoint = clamp(this.px, p.x + 25, p.x + p.w - 30);
          break;
        }
    if (this.py > 650) {
      this.lives--;
      this.combo = 0;
      this.sfx(false);
      if (this.lives <= 0) {
        this.finish(false, "MISSION ENDED · TRY ANOTHER FLIGHT");
        return;
      }
      this.px = this.checkpoint;
      this.py = 400;
      this.vy = 0;
      this.message("SUIT RESET · " + this.lives + " LIVES", false);
    }
    this.hero.setPosition(this.px, this.py).setFlipX(direction < 0);
    if (!this.grounded) this.pose(this.vy < 0 ? 11 : 12, 0.1);
    else if (direction) this.pose(Math.floor(this.elapsed * 11) % 8, 0.1);
    else this.pose(8, 0.1);
    for (const star of this.stars)
      if (
        !star.taken &&
        Math.abs(star.x - this.px) < 35 &&
        Math.abs(star.y - (this.py - 55)) < 55
      ) {
        star.taken = true;
        star.sprite.destroy();
        this.collected++;
        this.score += 50;
        this.sfx();
      }
    this.cameras.main.scrollX = clamp(this.px - 280, 0, 3400);
    if (this.px > 4080 && this.py <= 460) {
      this.score +=
        500 + Math.floor((this.bridge.config.duration - this.elapsed) * 4);
      this.finish(true, "THE MOON IS YOURS");
    }
  }
  protected extra() {
    return {
      lives: this.lives,
      stars: this.collected,
      mission: Math.floor((this.px / 4100) * 100),
    };
  }
}
