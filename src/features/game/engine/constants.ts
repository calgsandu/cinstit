export const TICK_RATE = 60; // ticks/secunda, timestep fix
// Rezolutie logica clasica Flappy (288x512). Randarea o scaleaza pixel-perfect
// la ecran (imageSmoothing off) pentru look retro. Simularea ruleaza mereu in
// aceste coordonate => coliziunile raman deterministe pe server.
export const WORLD_W = 288;
export const WORLD_H = 512;
export const GROUND_H = 56; // banda de sol; podeaua de coliziune = WORLD_H - GROUND_H
export const FLOOR_Y = WORLD_H - GROUND_H;
export const MAX_TICKS = TICK_RATE * 600; // 10 min hard cap

// Dificultate EXTREMA — aproape imposibil. Gap mic care se inchide rapid,
// viteza mare care creste agresiv, tevi dese. Toate intr-un singur loc.
export const DIFFICULTY = {
  gravity: 0.50,
  flapVy: -7.6,
  playerX: 80,
  playerRadius: 12,
  pipeWidth: 52,
  spawnEveryTicks: 56,
  gapStart: 104,
  gapMin: 66,
  gapShrinkPerPoint: 3.5,
  speedStart: 3.3,
  speedRampPerPoint: 0.16,
  speedMax: 8.5,
  gapCenterMin: 80,
  gapCenterMax: 380,
} as const;
