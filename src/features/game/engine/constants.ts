export const TICK_RATE = 60; // ticks/secunda, timestep fix
export const WORLD_W = 430;
export const WORLD_H = 640;
export const MAX_TICKS = TICK_RATE * 600; // 10 min hard cap

// Toate constantele de dificultate intr-un singur loc. Jocul e greu by design.
export const DIFFICULTY = {
  gravity: 0.45,
  flapVy: -7.2,
  playerX: 110,
  playerRadius: 17,
  pipeWidth: 64,
  spawnEveryTicks: 78,
  gapStart: 150,
  gapMin: 106,
  gapShrinkPerPoint: 2.5,
  speedStart: 3.1,
  speedRampPerPoint: 0.06,
  speedMax: 5.4,
  gapCenterMin: 110,
  gapCenterMax: 530,
} as const;
