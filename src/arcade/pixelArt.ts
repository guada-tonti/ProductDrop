import Phaser from "phaser";
// Original generated 16-bit object atlas, normalized to 128px transparent cells.
export function buildProps(scene: Phaser.Scene) {
  const names = [
    "cup",
    "tall",
    "shake",
    "shake-tall",
    "milk",
    "berry",
    "chocolate",
    "cream",
    "cherry",
    "ball",
    "star",
    "file",
    "cd",
    "virus",
    "cone",
    "sparkles",
  ];
  names.forEach((n, i) =>
    scene.textures
      .get("props")
      .add(n, 0, (i % 4) * 128, Math.floor(i / 4) * 128, 128, 128),
  );
}
