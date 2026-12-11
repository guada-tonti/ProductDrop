export const GAME_IDS = [
  "cruiser",
  "orbit",
  "groove",
  "volt",
  "rebel",
  "cyber",
] as const;
export type GameId = (typeof GAME_IDS)[number];
export type Control = "left" | "up" | "down" | "right" | "action";
export interface GameConfig {
  id: GameId;
  model: string;
  title: string;
  tagline: string;
  description: string;
  controls: string;
  accent: string;
  ink: string;
  duration: number;
  bpm: number;
  thresholds: [number, number, number];
  goal: string;
}
export const GAMES: GameConfig[] = [
  {
    id: "cruiser",
    model: "CRUISER 50",
    title: "SHAKE IT UP!",
    tagline: "GOOD TASTE. GREAT TIMING.",
    description:
      "Read the ticket. Choose a glass, base and flavour. Add the requested topping, then serve. Wrong orders cost 3 seconds.",
    controls: "CLICK / TAP ingredients · SERVE to deliver",
    accent: "#ed8e7d",
    ink: "#173d38",
    duration: 60,
    bpm: 144,
    thresholds: [300, 700, 1200],
    goal: "Serve as many perfect milkshakes as you can in 60 seconds.",
  },
  {
    id: "orbit",
    model: "ORBIT 60",
    title: "MISSION TO THE MOON",
    tagline: "ONE SMALL STEP. ONE GIANT DROP.",
    description:
      "Cross the lunar platforms, collect stars and reach the landing module. Watch the gaps. Three lives, one mission.",
    controls: "← → move · SPACE jump · hold → to run",
    accent: "#ffb52e",
    ink: "#142958",
    duration: 75,
    bpm: 108,
    thresholds: [250, 650, 1050],
    goal: "Reach the lunar base. Stars improve your reward.",
  },
  {
    id: "groove",
    model: "GROOVE 70",
    title: "BOOGIE ALL NIGHT",
    tagline: "FIND YOUR FEET. FEEL THE FUNK.",
    description:
      "Hit the arrows as they meet the glowing line. Two arrows together mean a double step. Keep the combo alive.",
    controls: "← ↑ ↓ → on the beat · use the four touch pads",
    accent: "#efad30",
    ink: "#40231f",
    duration: (64 * 60) / 112,
    bpm: 112,
    thresholds: [1000, 2500, 4500],
    goal: "Dance through a 64-beat original disco track.",
  },
  {
    id: "volt",
    model: "VOLT 80",
    title: "ROLLER RUSH",
    tagline: "FOUR WHEELS. ALL ATTITUDE.",
    description:
      "Read the trick, then enter its arrow sequence before the timer runs out. Jump the cones with SPACE. This is a reflex game, not a rhythm game.",
    controls: "← ↑ ↓ → complete tricks · SPACE jump",
    accent: "#f42f99",
    ink: "#171142",
    duration: 45,
    bpm: 124,
    thresholds: [500, 1300, 2500],
    goal: "Finish the rink with the biggest trick combo.",
  },
  {
    id: "rebel",
    model: "REBEL 90",
    title: "RULE THE COURT",
    tagline: "YOUR SHOT. YOUR BLOCK.",
    description:
      "Hold SPACE to charge power. Release in the green zone. Press SPACE again when the moving aim marker is centred to shoot.",
    controls: "HOLD SPACE → RELEASE → PRESS AGAIN · or use SHOOT",
    accent: "#db4145",
    ink: "#172c30",
    duration: 60,
    bpm: 90,
    thresholds: [300, 800, 1500],
    goal: "Make consecutive baskets to build your streak.",
  },
  {
    id: "cyber",
    model: "CYBER 00",
    title: "CYBER DOWNLOAD",
    tagline: "CONNECT. COLLECT. COMPLETE.",
    description:
      "Move between three lanes to catch files and CDs. Avoid viruses: they erase progress and briefly interrupt the connection.",
    controls: "← → switch lanes · or tap a lane",
    accent: "#f58fc6",
    ink: "#172d58",
    duration: 60,
    bpm: 132,
    thresholds: [300, 900, 1400],
    goal: "Fill the download bar to 100% before the connection times out.",
  },
];
export const REWARDS = [
  { name: "Bronze", discount: 5 },
  { name: "Silver", discount: 10 },
  { name: "Gold", discount: 15 },
];
export function rewardFor(
  config: GameConfig,
  score: number,
  completed: boolean,
) {
  let rank = config.thresholds.reduce(
    (rank, n, i) => (score >= n ? i + 1 : rank),
    0,
  );
  if (["orbit", "cyber"].includes(config.id) && !completed)
    rank = Math.min(rank, 1);
  return rank;
}
export interface PersonalBest {
  score: number;
  reward: number;
}
export function saveBest(
  id: GameId,
  score: number,
  reward: number,
): PersonalBest {
  const previous = readBest(id);
  const best = {
    score: Math.max(previous.score, Math.floor(Math.max(0, score))),
    reward: Math.max(previous.reward, Math.min(3, Math.max(0, reward))),
  };
  try {
    localStorage.setItem("kampus.arcade.v1." + id, JSON.stringify(best));
  } catch {
    /* Private mode still permits playing. */
  }
  return best;
}
export function readBest(id: GameId): PersonalBest {
  try {
    const v = JSON.parse(
      localStorage.getItem("kampus.arcade.v1." + id) || "{}",
    );
    return {
      score: Number.isFinite(v.score) ? Math.max(0, v.score) : 0,
      reward: Number.isInteger(v.reward)
        ? Math.min(3, Math.max(0, v.reward))
        : 0,
    };
  } catch {
    return { score: 0, reward: 0 };
  }
}
export const asset = (id: GameId, name: string) =>
  `${import.meta.env.BASE_URL}games/kampus-arcade-v1/${id}/${name === "background.webp" ? (id === "orbit" ? "background-clean-v2.webp" : id === "rebel" ? "background-court-v2.webp" : name) : name}`;
