import test from "node:test";
import assert from "node:assert/strict";
import { runReplay, validateFlapTicks } from "@/features/game/engine/replay";
import { createSim, stepSim } from "@/features/game/engine/sim";

// Joaca "cinstit" cu un bot simplu si returneaza trace-ul + scorul real.
function honestRun(seed: string) {
  const sim = createSim(seed);
  const flapTicks: number[] = [];
  while (sim.alive && sim.tick < 20_000) {
    const flap = sim.vy > 2.5;
    if (flap) flapTicks.push(sim.tick + 1);
    stepSim(sim, flap);
  }
  return { flapTicks, score: sim.score };
}

test("replay reproduces the honest score exactly", () => {
  const { flapTicks, score } = honestRun("replay-seed-1");
  const result = runReplay("replay-seed-1", flapTicks);
  assert.ok(result.ok);
  if (result.ok) assert.equal(result.score, score);
});

test("flap tick validation rejects malformed traces", () => {
  assert.equal(validateFlapTicks([5, 5]), false);
  assert.equal(validateFlapTicks([10, 3]), false);
  assert.equal(validateFlapTicks([1.5]), false);
  assert.equal(validateFlapTicks([0]), false);
  assert.equal(validateFlapTicks([-3]), false);
  assert.equal(validateFlapTicks("nope"), false);
  assert.equal(validateFlapTicks([1, 2, 3]), true);
  assert.equal(validateFlapTicks([]), true);
});

test("tampered trace gets only its own replayed score, never a declared one", () => {
  const { flapTicks, score } = honestRun("replay-seed-2");
  const tampered = flapTicks.slice(0, Math.floor(flapTicks.length / 2));
  const result = runReplay("replay-seed-2", tampered);
  assert.ok(result.ok);
  if (result.ok) assert.ok(result.score <= score);
});

test("empty trace replays to score 0 in finite time", () => {
  const result = runReplay("replay-seed-3", []);
  assert.ok(result.ok);
  if (result.ok) assert.equal(result.score, 0);
});
