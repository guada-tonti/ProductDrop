import { BaseScene } from "../BaseScene";
import type { Bridge } from "../types";
import type { Control } from "../config";
import { discoChart, judgeTiming } from "../math";
import Phaser from "phaser";
const dirs = ["left", "up", "down", "right"];
const glyph = ["←", "↑", "↓", "→"];
export class GrooveScene extends BaseScene {
  private notes = discoChart();
  private arrows: Phaser.GameObjects.Text[] = [];
  private song = 0;
  private hits = 0;
  private misses = 0;
  private lastHit = -1;
  constructor(bridge: Bridge) {
    super("groove", bridge);
  }
  protected build() {
    this.music?.once(Phaser.Sound.Events.COMPLETE, () =>
      this.finish(true, "THE NIGHT BELONGS TO YOU"),
    );
    this.background(565);
    this.add.rectangle(770, 270, 390, 540, 0x291d29, 0.97);
    this.character(280, 495, 290);
    const g = this.add.graphics();
    for (let i = 0; i < 4; i++) {
      g.lineStyle(1, 0xe5b275, 0.25);
      g.strokeRect(596 + i * 84, 32, 75, 435);
      g.fillStyle(0xe5b275, 0.2);
      g.fillRect(596 + i * 84, 405, 75, 40);
      this.add
        .text(633 + i * 84, 425, glyph[i], {
          fontSize: "36px",
          fontFamily: "monospace",
          color: "#e7d6b5",
        })
        .setOrigin(0.5);
    }
    g.lineStyle(3, 0xffd374);
    g.lineBetween(590, 425, 935, 425);
    this.add
      .text(760, 495, "HIT THE LINE · FEEL THE GROOVE", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#f8d292",
      })
      .setOrigin(0.5);
    this.arrows = this.notes.map((n) =>
      this.add
        .text(633 + n.lane * 84, -50, glyph[n.lane], {
          fontFamily: "monospace",
          fontSize: "40px",
          color: ["#f9ae3e", "#ffeac7", "#d06a41", "#7fb39b"][n.lane],
          stroke: "#342028",
          strokeThickness: 4,
        })
        .setOrigin(0.5),
    );
    this.flash.setPosition(280, 100);
  }
  protected onPress(c: Control) {
    const lane = dirs.indexOf(c);
    if (lane < 0) return;
    const note = this.notes
      .filter((n) => n.lane === lane && !n.hit && !n.missed)
      .sort(
        (a, b) => Math.abs(a.time - this.song) - Math.abs(b.time - this.song),
      )[0];
    const judgement = note ? judgeTiming(note.time - this.song) : "MISS";
    if (judgement === "MISS") {
      this.combo = 0;
      this.message("MISS", false);
      this.sfx(false);
      return;
    }
    note.hit = true;
    this.hits++;
    this.combo++;
    this.score +=
      ({ PERFECT: 100, GREAT: 75, GOOD: 45 }[judgement] || 0) +
      Math.min(50, this.combo * 2);
    this.pose(this.song - this.lastHit < 0.12 ? 5 : [1, 2, 4, 3][lane], 0.22);
    if (this.combo % 8 === 0) this.pose(7, 0.4);
    this.lastHit = this.song;
    this.message(
      judgement + (this.combo >= 8 ? " · " + this.combo + " COMBO" : ""),
    );
    this.sfx();
  }
  protected tick(_dt: number) {
    const sound = this.music as Phaser.Sound.WebAudioSound;
    this.song = Math.max(this.song, Number(sound.seek) || 0);
    this.elapsed = this.song;
    for (let i = 0; i < this.notes.length; i++) {
      const n = this.notes[i],
        sprite = this.arrows[i],
        until = n.time - this.song;
      if (!n.hit && !n.missed && until < -0.18) {
        n.missed = true;
        this.misses++;
        this.combo = 0;
        this.message("MISS", false);
      }
      sprite.setVisible(!n.hit && !n.missed && until < 1.85);
      sprite.y = 425 - (until / 1.8) * 360;
    }
    if (this.elapsed >= this.bridge.config.duration - 0.12)
      this.finish(true, "THE NIGHT BELONGS TO YOU");
  }
  protected extra() {
    return {
      hits: this.hits,
      misses: this.misses,
      beat: Math.floor((this.song * 112) / 60) + 1,
    };
  }
}
