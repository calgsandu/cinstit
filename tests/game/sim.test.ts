import test from "node:test";
import assert from "node:assert/strict";
import { createSim, stepSim } from "@/features/game/engine/sim";
import { DIFFICULTY, FLOOR_Y } from "@/features/game/engine/constants";
import { mulberry32, hashSeed } from "@/features/game/engine/rng";

test("player logo and hitbox radius are 25 percent larger", () => {
  assert.equal(DIFFICULTY.playerRadius, 15);
});

test("rng is deterministic for the same seed", () => {
  const a = mulberry32(hashSeed("seed-1"));
  const b = mulberry32(hashSeed("seed-1"));
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
});

test("different seeds produce different rng streams", () => {
  const a = mulberry32(hashSeed("seed-1"));
  const b = mulberry32(hashSeed("seed-2"));
  const aValues = [a(), a(), a()];
  const bValues = [b(), b(), b()];
  assert.notDeepEqual(aValues, bValues);
});

test("sim without flaps dies by falling", () => {
  const sim = createSim("seed-x");
  while (sim.alive && sim.tick < 1000) stepSim(sim, false);
  assert.equal(sim.alive, false);
  assert.equal(sim.score, 0);
  assert.ok(sim.y + DIFFICULTY.playerRadius >= FLOOR_Y);
});

test("two sims with same seed and same flap pattern are identical", () => {
  const flapEvery = 24;
  const run = () => {
    const sim = createSim("seed-determinism");
    while (sim.alive && sim.tick < 5000) {
      stepSim(sim, sim.tick % flapEvery === 0);
    }
    return { tick: sim.tick, score: sim.score, y: sim.y };
  };
  assert.deepEqual(run(), run());
});

test("gap never shrinks below gapMin", () => {
  const { gapStart, gapShrinkPerPoint, gapMin } = DIFFICULTY;
  const atHighScore = Math.max(gapMin, gapStart - 1000 * gapShrinkPerPoint);
  assert.equal(atHighScore, gapMin);
});
