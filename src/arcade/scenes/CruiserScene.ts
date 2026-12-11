import { BaseScene } from "../BaseScene";
import type { Bridge } from "../types";
import Phaser from "phaser";
type Shake = { cup: string; base: string; flavour: string; topping: string };
export class CruiserScene extends BaseScene {
  private order: Shake = {
    cup: "classic",
    base: "milk",
    flavour: "berry",
    topping: "none",
  };
  private selected: Shake = { cup: "", base: "", flavour: "", topping: "none" };
  private orders = 0;
  private busy = false;
  private mixingUntil = 0;
  private preview!: Phaser.GameObjects.Container;
  constructor(bridge: Bridge) {
    super("cruiser", bridge);
  }
  protected build() {
    this.background();
    this.add.rectangle(480, 470, 960, 140, 0x163d37, 0.95).setDepth(1);
    this.add.rectangle(480, 407, 960, 16, 0xe1e4d0).setDepth(2);
    this.add.rectangle(480, 419, 960, 8, 0x739391).setDepth(2);
    this.character(260, 491, 265);
    this.preview = this.add.container(585, 390).setDepth(4);
    this.newOrder();
  }
  private newOrder() {
    const n = this.orders;
    this.order = {
      cup: n % 3 === 1 ? "tall" : "classic",
      base: n >= 2 && n % 3 === 2 ? "oat" : "milk",
      flavour: ["berry", "chocolate", "vanilla"][n % 3],
      topping: n < 3 ? "none" : n % 2 ? "cream" : "cherry",
    };
    this.selected = { cup: "", base: "", flavour: "", topping: "none" };
    this.drawShake();
    this.publish();
  }
  protected onAction(name: string) {
    if (this.busy) return;
    if (name === "clear") {
      this.selected = { cup: "", base: "", flavour: "", topping: "none" };
      this.drawShake();
    } else if (name === "serve") {
      const correct = (Object.keys(this.order) as (keyof Shake)[]).every(
        (k) => this.order[k] === this.selected[k],
      );
      this.busy = true;
      if (correct) {
        this.orders++;
        this.combo++;
        this.score += 100 + Math.min(100, this.combo * 10);
        this.message("ORDER UP!");
        this.pose(2, 0.7);
        this.sfx();
      } else {
        this.elapsed += 3;
        this.combo = 0;
        this.message("CHECK THE TICKET · −3 SEC", false);
        this.pose(4, 0.7);
        this.sfx(false);
      }
      this.time.delayedCall(700, () => {
        this.busy = false;
        if (correct) this.newOrder();
        this.publish();
      });
    } else {
      const [category, value] = name.split(":");
      if (["cup", "base", "flavour", "topping"].includes(category)) {
        this.selected[category as keyof Shake] = value;
        if (category === "base" || category === "flavour")
          this.mixingUntil = this.elapsed + 0.6;
        this.pose(category === "base" ? 1 : 5, 0.25);
        this.drawShake();
        this.sfx();
      }
    }
    this.publish();
  }
  private drawShake() {
    this.preview.removeAll(true);
    if (!this.selected.cup) return;
    const h = this.selected.cup === "tall" ? 185 : 155;
    const frame = this.selected.base
      ? this.selected.cup === "tall"
        ? "shake-tall"
        : "shake"
      : this.selected.cup === "tall"
        ? "tall"
        : "cup";
    this.preview.add(
      this.add.image(0, -h / 2, "props", frame).setDisplaySize(150, h),
    );
    if (
      this.selected.base &&
      this.selected.flavour &&
      this.selected.flavour !== "vanilla"
    ) {
      const g = this.add.graphics();
      g.fillStyle(this.selected.flavour === "berry" ? 0xef8ca4 : 0x89543b, 0.4);
      g.fillPoints(
        [
          { x: -41, y: -h + 35 },
          { x: 41, y: -h + 35 },
          { x: 25, y: -46 },
          { x: -25, y: -46 },
        ],
        true,
      );
      this.preview.add(g);
    }
    if (this.selected.topping !== "none") {
      const icon = this.add
        .image(0, -h - 12, "props", this.selected.topping)
        .setDisplaySize(85, 85);
      this.preview.add(icon);
    }
    if (this.selected.flavour) {
      const frame =
        this.selected.flavour === "berry"
          ? "berry"
          : this.selected.flavour === "chocolate"
            ? "chocolate"
            : "cream";
      this.preview.add(
        this.add.image(0, -h / 2, "props", frame).setDisplaySize(42, 42),
      );
    }
  }
  protected tick(_dt: number) {
    if (!this.busy && this.elapsed < this.mixingUntil)
      this.pose(Math.floor(this.elapsed * 10) % 2 ? 1 : 6, 0.1);
  }
  protected extra() {
    return {
      order: this.order,
      selected: this.selected,
      orders: this.orders,
      busy: this.busy,
    };
  }
}
