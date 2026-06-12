import { MAX_TICKS } from "./constants";
import { createSim, stepSim } from "./sim";

export type ReplayResult =
  | { ok: true; score: number; ticks: number }
  | { ok: false; reason: string };

const MAX_FLAPS = 10_000;

export function validateFlapTicks(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length > MAX_FLAPS) return false;
  let prev = 0;
  for (const t of value) {
    if (!Number.isInteger(t) || t < 1 || t > MAX_TICKS || t <= prev) {
      return false;
    }
    prev = t;
  }
  return true;
}

// Re-ruleaza simularea pe server cu acelasi seed + inputuri. Scorul
// rezultat este SINGURUL scor care se stocheaza vreodata.
export function runReplay(seed: string, flapTicks: number[]): ReplayResult {
  if (!validateFlapTicks(flapTicks)) {
    return { ok: false, reason: "trace de inputuri invalid" };
  }
  const flapSet = new Set(flapTicks);
  const sim = createSim(seed);
  while (sim.alive && sim.tick < MAX_TICKS) {
    stepSim(sim, flapSet.has(sim.tick + 1));
  }
  if (sim.alive) {
    return { ok: false, reason: "simularea nu s-a terminat (max ticks)" };
  }
  return { ok: true, score: sim.score, ticks: sim.tick };
}
