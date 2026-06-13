import { DIFFICULTY as D, FLOOR_Y, MAX_TICKS, WORLD_H, WORLD_W } from "./constants";
import { hashSeed, mulberry32 } from "./rng";

export type Pipe = {
  x: number;
  gapCenter: number;
  gapSize: number;
  passed: boolean;
};

export type SimState = {
  tick: number;
  y: number;
  vy: number;
  score: number;
  alive: boolean;
  pipes: Pipe[];
  rng: () => number;
};

export function createSim(seed: string): SimState {
  return {
    tick: 0,
    y: WORLD_H / 2,
    vy: 0,
    score: 0,
    alive: true,
    pipes: [],
    rng: mulberry32(hashSeed(seed)),
  };
}

const gapSizeForScore = (score: number) =>
  Math.max(D.gapMin, D.gapStart - score * D.gapShrinkPerPoint);
const speedForScore = (score: number) =>
  Math.min(D.speedMax, D.speedStart + score * D.speedRampPerPoint);

// Un tick de simulare. Muteaza starea in loc; identic pe client si server.
export function stepSim(s: SimState, flap: boolean): SimState {
  if (!s.alive || s.tick >= MAX_TICKS) return s;
  s.tick += 1;
  if (flap) s.vy = D.flapVy;
  s.vy += D.gravity;
  s.y += s.vy;

  if (s.tick % D.spawnEveryTicks === 0) {
    const r = s.rng();
    s.pipes.push({
      x: WORLD_W + D.pipeWidth,
      gapCenter: D.gapCenterMin + r * (D.gapCenterMax - D.gapCenterMin),
      gapSize: gapSizeForScore(s.score),
      passed: false,
    });
  }

  const speed = speedForScore(s.score);
  for (const p of s.pipes) p.x -= speed;
  s.pipes = s.pipes.filter((p) => p.x + D.pipeWidth > -10);

  for (const p of s.pipes) {
    if (!p.passed && p.x + D.pipeWidth < D.playerX - D.playerRadius) {
      p.passed = true;
      s.score += 1;
    }
  }

  if (s.y - D.playerRadius <= 0 || s.y + D.playerRadius >= FLOOR_Y) {
    s.alive = false;
    return s;
  }
  for (const p of s.pipes) {
    const inX =
      D.playerX + D.playerRadius > p.x &&
      D.playerX - D.playerRadius < p.x + D.pipeWidth;
    if (!inX) continue;
    const top = p.gapCenter - p.gapSize / 2;
    const bottom = p.gapCenter + p.gapSize / 2;
    if (s.y - D.playerRadius < top || s.y + D.playerRadius > bottom) {
      s.alive = false;
      return s;
    }
  }
  return s;
}
