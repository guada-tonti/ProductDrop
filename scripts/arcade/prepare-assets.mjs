// Non-destructive sprite-cell normalization and lossless web delivery; originals stay untouched.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "../../tools/model-lab/node_modules/sharp/dist/index.mjs";
const output = path.resolve(process.argv[2] || "public/games/kampus-arcade-v1");
const metadata = path.resolve(process.argv[3] || `docs/arcade/${path.basename(output)}-manifest.json`);
const generated =
  "/Users/guada/.codex/generated_images/01a2388e-1d10-7443-bc8b-65c293ec7a1d/";
const sources = [
  [
    "cruiser",
    generated + "exec-1bcd4ad9-a8bc-4afa-9135-29f06f650577.png",
    "/Users/guada/Downloads/1-cruiser.png",
    [0.235, 0.115, 0.756, 0.419],
  ],
  [
    "orbit",
    "/Users/guada/Desktop/1 Guada/0 Proyectos/Product Drop material/minijuegos/personajeOrbit60.png",
    "/Users/guada/Downloads/2-orbit.png",
    [0.451, 0.152, 0.533, 0.357],
  ],
  [
    "groove",
    generated + "exec-77d0cba1-c531-4149-a1f6-3fb1943d37e9.png",
    "/Users/guada/Downloads/3-70.png",
    [0.238, 0.197, 0.387, 0.655],
  ],
  [
    "volt",
    generated + "exec-1f63af43-bc4d-4190-b59c-8da96e248b3c.png",
    "/Users/guada/Downloads/4-volt80.png",
    [0.258, 0.025, 0.728, 0.391],
  ],
  [
    "rebel",
    generated + "exec-3e9873ed-2482-436a-8cfc-ce12d276a95d.png",
    "/Users/guada/Downloads/5-rebel90.png",
    [0.383, 0.015, 0.608, 0.495],
  ],
  [
    "cyber",
    generated + "exec-3884aefd-d02f-49d4-bdab-02441dd20213.png",
    "/Users/guada/Downloads/6-cyber00.png",
    [0.259, 0.113, 0.726, 0.374],
  ],
];
const report = [];
for (const [id, source, board, crop] of sources) {
  const dir = path.join(output, id);
  await fs.mkdir(dir, { recursive: true });
  for (const name of ["character.webp", "background.webp"])
    try {
      await fs.access(path.join(dir, name));
      throw Error("Refusing to overwrite " + id + "/" + name);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  const { width, height } = await sharp(source).metadata(),
    rows = id === "orbit" ? 4 : 2,
    cells = [];
  let tallest = 0,
    widest = 0;
  for (let i = 0; i < 4 * rows; i++) {
    const left = Math.floor(((i % 4) * width) / 4),
      top = Math.floor((Math.floor(i / 4) * height) / rows),
      right = Math.floor((((i % 4) + 1) * width) / 4),
      bottom = Math.floor(((Math.floor(i / 4) + 1) * height) / rows);
    const { data, info } = await sharp(source)
      .extract({ left, top, width: right - left, height: bottom - top })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let minX = info.width,
      minY = info.height,
      maxX = 0,
      maxY = 0;
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++)
        if (data[(y * info.width + x) * 4 + 3] > 100) {
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
    const w = maxX - minX + 1,
      h = maxY - minY + 1;
    cells.push({
      raw: data,
      info,
      bounds: { left: minX, top: minY, width: w, height: h },
    });
    tallest = Math.max(tallest, h);
    widest = Math.max(widest, w);
  }
  const scale = Math.min(235 / tallest, 240 / widest);
  const composite = [];
  for (let i = 0; i < cells.length; i++) {
    const { raw, info, bounds } = cells[i],
      w = Math.round(bounds.width * scale),
      h = Math.round(bounds.height * scale);
    const png = await sharp(raw, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .extract(bounds)
      .resize(w, h, { kernel: "nearest" })
      .png()
      .toBuffer();
    composite.push({
      input: png,
      left: (i % 4) * 256 + Math.floor((256 - w) / 2),
      top: Math.floor(i / 4) * 256 + 248 - h,
    });
  }
  await sharp({
    create: {
      width: 1024,
      height: rows * 256,
      channels: 4,
      background: "#00000000",
    },
  })
    .composite(composite)
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(dir, "character.webp"));
  const meta = await sharp(board).metadata();
  const [a, b, c, d] = crop;
  await sharp(board)
    .extract({
      left: Math.round(a * meta.width),
      top: Math.round(b * meta.height),
      width: Math.round(c * meta.width),
      height: Math.round(d * meta.height),
    })
    .resize({ width: 1280, withoutEnlargement: true, kernel: "nearest" })
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(dir, "background.webp"));
  const poster = await sharp(path.join(dir, "character.webp"))
    .extract({
      left: 0,
      top: (id === "orbit" ? 2 : 0) * 256,
      width: 256,
      height: 256,
    })
    .webp({ lossless: true })
    .toFile(path.join(dir, "portrait.webp"));
  report.push({
    id,
    source,
    board,
    crop,
    frames: rows * 4,
    cell: [256, 256],
    anchor: [0.5, 248 / 256],
    normalization:
      "One shared scale per sheet; transparent bounds centred, foot baseline 248; nearest-neighbour only",
    characterBytes: (await fs.stat(path.join(dir, "character.webp"))).size,
    backgroundBytes: (await fs.stat(path.join(dir, "background.webp"))).size,
  });
  console.log("Prepared", id);
}
await fs.writeFile(
  metadata,
  JSON.stringify(report, null, 2),
);
