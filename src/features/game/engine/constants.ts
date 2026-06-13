export const TICK_RATE = 60; // ticks/secunda, timestep fix
// Spatiu logic portret (9:16). Simularea ruleaza mereu in aceste coordonate;
// randarea scaleaza la viewport. Asa coliziunile raman deterministe pe server.
export const WORLD_W = 540;
export const WORLD_H = 960;
export const MAX_TICKS = TICK_RATE * 600; // 10 min hard cap

// Toate constantele de dificultate intr-un singur loc. Jocul e GREU by design:
// gravitatie mare, gap stramt care se inchide repede, viteza care urca agresiv.
export const DIFFICULTY = {
  gravity: 0.62,
  flapVy: -9.2,
  playerX: 150,
  playerRadius: 20,
  pipeWidth: 92,
  spawnEveryTicks: 74,
  gapStart: 215,
  gapMin: 140,
  gapShrinkPerPoint: 5,
  speedStart: 5.0,
  speedRampPerPoint: 0.18,
  speedMax: 11,
  gapCenterMin: 170,
  gapCenterMax: 790,
} as const;
