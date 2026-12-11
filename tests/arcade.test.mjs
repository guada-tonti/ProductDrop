import assert from "node:assert/strict";
import ts from "typescript";
import fs from "node:fs/promises";
async function moduleFrom(file) {
  const source = await fs.readFile(file, "utf8");
  return import(
    "data:text/javascript;base64," +
      Buffer.from(
        ts.transpileModule(source, {
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2020,
          },
        }).outputText,
      ).toString("base64")
  );
}
const math = await moduleFrom("src/arcade/math.ts");
const { GAMES, rewardFor, saveBest, readBest } = await moduleFrom(
  "src/arcade/config.ts",
);
assert.equal(GAMES.length, 6);
assert.equal(new Set(GAMES.map((g) => g.id)).size, 6);
assert.equal(
  math.lunarLanding(450, 464, 150, { x: 100, y: 460, w: 200 }),
  true,
);
assert.equal(
  math.lunarLanding(470, 485, 150, { x: 100, y: 460, w: 200 }),
  false,
);
assert.equal(
  math.lunarLanding(450, 464, 350, { x: 100, y: 460, w: 200 }),
  false,
);
assert.equal(math.shotResult(0.72, 0.5, 0).made, true);
assert.equal(math.shotResult(0.1, 0.5, 0).made, false);
assert.equal(math.shotResult(0.72, 0.9, 0).made, false);
assert.equal(math.shotResult(0.84, 0.5, 15).made, false);
assert.equal(math.judgeTiming(0.04), "PERFECT");
assert.equal(math.judgeTiming(-0.09), "GREAT");
assert.equal(math.judgeTiming(0.14), "GOOD");
assert.equal(math.judgeTiming(0.2), "MISS");
const chart = math.discoChart();
assert.deepEqual(chart, math.discoChart());
assert.ok(chart.some((n, i) => i && chart[i - 1].time === n.time));
assert.ok(
  chart.every(
    (n) =>
      Math.abs(n.time / (60 / 112) - Math.round(n.time / (60 / 112))) < 1e-7,
  ),
);
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) || null,
  setItem: (k, v) => store.set(k, v),
};
assert.equal(rewardFor(GAMES[0], 300, true), 1);
assert.equal(rewardFor(GAMES[0], 700, true), 2);
assert.equal(rewardFor(GAMES[0], 1200, true), 3);
assert.equal(rewardFor(GAMES[1], 2000, false), 1);
assert.deepEqual(saveBest("orbit", 2000, 3), { score: 2000, reward: 3 });
assert.deepEqual(saveBest("orbit", 500, 1), { score: 2000, reward: 3 });
assert.equal(readBest("cruiser").score, 0);
store.set("kampus.arcade.v1.cruiser", "invalid-json");
assert.equal(readBest("cruiser").score, 0);
const Driver = (await moduleFrom("src/performance/frameDriver.ts")).FrameDriver;
let frames = 0,
  id = 0;
const queue = new Map();
const driver = new Driver(
  {
    now: () => 0,
    raf: (fn) => {
      queue.set(++id, fn);
      return id;
    },
    cancelRaf: (n) => queue.delete(n),
  },
  () => frames++,
  { fps60: true, idle: false, hidden: false },
);
driver.wake();
driver.setSuspended(true);
assert.equal(queue.size, 0);
driver.wake();
assert.equal(queue.size, 0);
driver.setOptions({ fps60: false, idle: false, hidden: false });
assert.equal(queue.size, 0);
driver.setSuspended(false);
assert.equal(queue.size, 1);
driver.dispose();
assert.equal(queue.size, 0);
const assets = JSON.parse(await fs.readFile("docs/arcade/asset-manifest.json"));
assert.equal(assets.length, 6);
for (const asset of assets) {
  assert.deepEqual(asset.cell, [256, 256]);
  for (const f of [
    "character.webp",
    "portrait.webp",
    "background.webp",
    asset.id === "groove" ? "music.wav" : "music.m4a",
  ])
    assert.ok(
      (await fs.stat(`public/games/kampus-arcade-v1/${asset.id}/${f}`)).size >
        100,
    );
}
console.log(
  "PASS: six configurations, lunar landing, two-stage shot judgement, audio-aligned deterministic chart/chords, precision windows, reward boundaries/non-stacking/storage, exclusive tunnel render suspension and six asset packs.",
);
// Exercise actual scene controllers in a deterministic headless host; rendering/audio are the boundary stubs.
const stubSource = `export class BaseScene {constructor(key,bridge){this.bridge=bridge;this.score=0;this.combo=0;this.elapsed=0;this.finished=false;this.held=new Set();this.time={delayedCall:(ms,fn)=>fn()};this.cameras={main:{scrollX:0}};this.hero={x:480,y:0,setPosition(x,y){this.x=x;this.y=y;return this;},setFlipX(){return this;}};}sfx(){}message(){}pose(){}publish(){}prop(x,y){return {x,y,setVisible(){return this;},destroy(){}};}finish(completed,message){this.finished=true;this.result={completed,message,score:this.score};}}`;
const stubUrl =
  "data:text/javascript;base64," + Buffer.from(stubSource).toString("base64");
const mathSource = await fs.readFile("src/arcade/math.ts", "utf8");
const mathUrl =
  "data:text/javascript;base64," +
  Buffer.from(
    ts.transpileModule(mathSource, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText,
  ).toString("base64");
async function scene(name, index) {
  let code = ts.transpileModule(
    await fs.readFile(`src/arcade/scenes/${name}Scene.ts`, "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2020,
      },
    },
  ).outputText;
  code = code
    .replace(/from ['"]\.\.\/BaseScene['"]/g, `from '${stubUrl}'`)
    .replace(/from ['"]\.\.\/math['"]/g, `from '${mathUrl}'`)
    .replace(
      /import Phaser from ['"]phaser['"];?/g,
      "const Phaser={Math:{Linear:(a,b,t)=>a+(b-a)*t}};",
    );
  const Module = await import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
  return new Module[name + "Scene"]({ config: GAMES[index] });
}
const diner = await scene("Cruiser", 0);
diner.drawShake = () => {};
diner.newOrder();
diner.onAction("cup:classic");
diner.onAction("base:milk");
diner.onAction("flavour:berry");
diner.onAction("serve");
assert.equal(diner.score, 110);
assert.equal(diner.orders, 1);
diner.onAction("serve");
assert.equal(diner.elapsed, 3);
assert.equal(diner.combo, 0);
const moon = await scene("Orbit", 1);
moon.px = 4100;
moon.py = 450;
moon.tick(0.016);
assert.equal(moon.result.completed, true);
assert.ok(moon.score >= 500);
const fall = await scene("Orbit", 1);
fall.py = 680;
fall.lives = 1;
fall.tick(0.016);
assert.equal(fall.result.completed, false);
const dance = await scene("Groove", 2);
dance.song = dance.notes[0].time;
dance.onPress(["left", "up", "down", "right"][dance.notes[0].lane]);
assert.equal(dance.hits, 1);
assert.equal(dance.score, 102);
dance.song = 999;
dance.onPress("left");
assert.equal(dance.combo, 0);
assert.equal(dance.score, 102);
const skate = await scene("Volt", 3);
skate.onPress("left");
skate.onPress("right");
assert.equal(skate.tricks, 1);
assert.equal(skate.score, 195);
skate.onPress("right");
assert.equal(skate.combo, 0);
assert.ok(skate.faultUntil > 0);
const court = await scene("Rebel", 4);
court.ball = {
  setPosition() {
    return this;
  },
  rotation: 0,
};
court.onPress("action");
court.elapsed = 0.72 / 0.85;
court.onRelease("action");
assert.equal(court.phase, "aim");
court.tick(0);
court.onPress("action");
assert.equal(court.made, true);
court.elapsed += 1.2;
court.tick(0);
assert.equal(court.baskets, 1);
assert.equal(court.score, 115);
const digital = await scene("Cyber", 5);
digital.progress = 92;
digital.score = 920;
digital.items = [
  { lane: 1, virus: false, value: 8, sprite: { x: 480, y: 410, destroy() {} } },
];
digital.tick(0.016);
assert.equal(digital.result.completed, true);
assert.equal(digital.progress, 100);
const virus = await scene("Cyber", 5);
virus.progress = 50;
virus.items = [
  { lane: 1, virus: true, value: 0, sprite: { x: 480, y: 410, destroy() {} } },
];
virus.tick(0.016);
assert.equal(virus.progress, 25);
assert.ok(virus.frozenUntil > 0);
let storeCode = ts
  .transpileModule(await fs.readFile("src/arcade/store.ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
    },
  })
  .outputText.replace(/from ['"]react['"]/, `from '${import.meta.resolve("react")}'`);
globalThis.window = new EventTarget();
const { arcade } = await import(
  "data:text/javascript;base64," + Buffer.from(storeCode).toString("base64")
);
const camera = {
  currentZ: -127.123456789,
  targetZ: -129.87654321,
  velocityZ: -0.031,
};
const saved = { ...camera };
arcade.open(3, camera);
assert.equal(arcade.get().index, 3);
camera.currentZ = -999;
camera.targetZ = -200;
camera.velocityZ = 6;
arcade.close();
assert.deepEqual(camera, saved);
assert.equal(arcade.get().index, null);
console.log(
  "PASS: actual six scene win/failure/scoring controllers, penalties, timing, tricks, two-stage basket, data completion/virus recovery, exact camera current/target/velocity restoration.",
);

for (let lane = 0; lane < 3; lane++) {
  const idle = await scene("Cyber", 5);
  idle.lane = lane;
  idle.hero.x = [285, 480, 675][lane];
  for (let t = 0; t < 60 && !idle.finished; t += 1 / 60) {
    idle.elapsed = t;
    idle.tick(1 / 60);
  }
  assert.equal(
    Boolean(idle.result?.completed),
    false,
    "Cyber should require active collection: lane " + lane,
  );
}
const active = await scene("Cyber", 5);
for (let t = 0; t < 60 && !active.finished; t += 1 / 60) {
  active.elapsed = t;
  const next = [...active.items]
    .filter((item) => !item.virus && item.sprite.y > 160 && item.sprite.y < 440)
    .sort((a, b) => b.sprite.y - a.sprite.y)[0];
  let lane = next?.lane ?? active.lane;
  const dangerous = new Set(
    active.items
      .filter(
        (item) => item.virus && item.sprite.y > 365 && item.sprite.y < 450,
      )
      .map((item) => item.lane),
  );
  if (dangerous.has(lane))
    lane = [0, 1, 2].find((n) => !dangerous.has(n)) ?? lane;
  active.onAction("lane:" + lane);
  active.tick(1 / 60);
}
assert.equal(
  active.result?.completed,
  true,
  "Cyber remains completable with active collection and virus avoidance",
);
console.log(
  "PASS: all three idle lanes fail to auto-complete, active lane switching can complete Cyber.",
);
