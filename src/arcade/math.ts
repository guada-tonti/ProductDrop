export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export function lunarLanding(
  previousFeet: number,
  nextFeet: number,
  x: number,
  platform: { x: number; y: number; w: number },
) {
  return (
    previousFeet <= platform.y + 3 &&
    nextFeet >= platform.y &&
    x + 17 > platform.x &&
    x - 17 < platform.x + platform.w
  );
}
export function shotResult(power: number, aim: number, combo: number) {
  const tolerance = Math.max(0.075, 0.15 - combo * 0.006);
  return {
    made:
      Math.abs(power - 0.72) <= tolerance && Math.abs(aim - 0.5) <= tolerance,
    quality: clamp(
      1 - (Math.abs(power - 0.72) + Math.abs(aim - 0.5)) * 2,
      0,
      1,
    ),
  };
}
export function judgeTiming(seconds: number) {
  const a = Math.abs(seconds);
  return a <= 0.065
    ? "PERFECT"
    : a <= 0.115
      ? "GREAT"
      : a <= 0.18
        ? "GOOD"
        : "MISS";
}
export function discoChart(bpm = 112) {
  const pattern = [0, 2, 1, 3, 0, 1, 2, 3],
    notes: { time: number; lane: number; hit: boolean; missed: boolean }[] = [];
  for (let beat = 4; beat < 63; beat++) {
    notes.push({
      time: (beat * 60) / bpm,
      lane: pattern[beat % 8],
      hit: false,
      missed: false,
    });
    if (beat % 8 === 7)
      notes.push({
        time: (beat * 60) / bpm,
        lane: (pattern[beat % 8] + 2) % 4,
        hit: false,
        missed: false,
      });
  }
  return notes;
}
