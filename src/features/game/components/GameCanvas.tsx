"use client";

import { useEffect, useRef } from "react";
import {
  DIFFICULTY as D,
  TICK_RATE,
  WORLD_H,
  WORLD_W,
} from "@/features/game/engine/constants";
import { createSim, stepSim, type SimState } from "@/features/game/engine/sim";

const TICK_MS = 1000 / TICK_RATE;
const DEATH_FREEZE_MS = 650;
const GROUND_H = 56; // banda de sol (in spatiu logic)

// Font pixel 3x5 pentru cifre (retro). 1 = pixel aprins.
const DIGITS: Record<string, number[]> = {
  "0": [1,1,1, 1,0,1, 1,0,1, 1,0,1, 1,1,1],
  "1": [0,1,0, 1,1,0, 0,1,0, 0,1,0, 1,1,1],
  "2": [1,1,1, 0,0,1, 1,1,1, 1,0,0, 1,1,1],
  "3": [1,1,1, 0,0,1, 1,1,1, 0,0,1, 1,1,1],
  "4": [1,0,1, 1,0,1, 1,1,1, 0,0,1, 0,0,1],
  "5": [1,1,1, 1,0,0, 1,1,1, 0,0,1, 1,1,1],
  "6": [1,1,1, 1,0,0, 1,1,1, 1,0,1, 1,1,1],
  "7": [1,1,1, 0,0,1, 0,1,0, 0,1,0, 0,1,0],
  "8": [1,1,1, 1,0,1, 1,1,1, 1,0,1, 1,1,1],
  "9": [1,1,1, 1,0,1, 1,1,1, 0,0,1, 1,1,1],
};

type Props = {
  seed: string;
  logoSrc: string;
  onScore: (score: number) => void;
  onGameOver: (flapTicks: number[], finalScore: number) => void;
};

export function GameCanvas({ seed, logoSrc, onScore, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onGameOverRef = useRef(onGameOver);
  const onScoreRef = useRef(onScore);

  useEffect(() => {
    onGameOverRef.current = onGameOver;
    onScoreRef.current = onScore;
  }, [onGameOver, onScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Buffer logic 288x512 desenat la 1x apoi scalat pixel-perfect (smoothing off).
    const buf = document.createElement("canvas");
    buf.width = WORLD_W;
    buf.height = WORLD_H;
    const bc = buf.getContext("2d");
    if (!bc) return;
    bc.imageSmoothingEnabled = false;
    ctx.imageSmoothingEnabled = false;

    // Logo pixelat: desenat intr-un buffer mic apoi scalat fara smoothing.
    const PX = D.playerRadius * 2; // ~24px logic
    const logoBuf = document.createElement("canvas");
    logoBuf.width = PX;
    logoBuf.height = PX;
    const lc = logoBuf.getContext("2d");
    let logoReady = false;
    const logo = new Image();
    logo.onload = () => {
      if (lc) {
        lc.imageSmoothingEnabled = false;
        lc.clearRect(0, 0, PX, PX);
        lc.drawImage(logo, 0, 0, PX, PX);
        logoReady = true;
      }
    };
    logo.src = logoSrc;

    let vw = 0;
    let vh = 0;
    let scale = 1;
    let dx = 0;
    let dy = 0;
    const resize = () => {
      // Citeste dimensiunea reala a canvas-ului (fixed inset-0), robust pe
      // mobil unde innerHeight oscileaza cu bara de adrese.
      const rect = canvas.getBoundingClientRect();
      vw = Math.round(rect.width) || window.innerWidth;
      vh = Math.round(rect.height) || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      // FIT complet: tot terenul vizibil pe orice ecran (fara crop), centrat.
      scale = Math.min(vw / WORLD_W, vh / WORLD_H);
      dx = Math.round((vw - WORLD_W * scale) / 2);
      dy = Math.round((vh - WORLD_H * scale) / 2);
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);
    window.visualViewport?.addEventListener("resize", resize);

    const sim: SimState = createSim(seed);
    const flapTicks: number[] = [];
    let pendingFlap = false;
    let started = false;
    let reported = false;
    let lastScore = 0;
    let groundScroll = 0;
    let shake = 0;
    let deathAt = 0;
    let raf = 0;
    let acc = 0;
    let last = performance.now();
    let flapAnim = 0;

    let lastFlapAt = 0;
    const flap = () => {
      if (!sim.alive) return;
      // debounce: pe mobil acelasi tap poate genera touchstart + pointerdown
      const now = performance.now();
      if (now - lastFlapAt < 40) return;
      lastFlapAt = now;
      started = true;
      pendingFlap = true;
      flapAnim = 8;
    };
    const onPointer = (e: Event) => {
      e.preventDefault();
      flap();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        flap();
      }
    };
    // pointerdown acopera mouse+touch+pen; touchstart e fallback pentru
    // browsere mobile vechi. Ambele cu passive:false ca preventDefault sa tina.
    canvas.addEventListener("pointerdown", onPointer, { passive: false });
    canvas.addEventListener("touchstart", onPointer, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("keydown", onKey);

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      bc.fillStyle = color;
      bc.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const drawNumber = (value: string, cx: number, top: number, s: number) => {
      const glyphW = 3 * s;
      const gap = s;
      const totalW = value.length * glyphW + (value.length - 1) * gap;
      let x = cx - totalW / 2;
      for (const ch of value) {
        const g = DIGITS[ch];
        if (g) {
          for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 3; c++) {
              if (g[r * 3 + c]) {
                px(x + c * s, top + r * s, s, s, "#ffffff");
              }
            }
          }
          // umbra retro
          for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 3; c++) {
              if (g[r * 3 + c]) {
                bc.fillStyle = "rgba(0,0,0,0.18)";
                bc.fillRect(Math.round(x + c * s + s), Math.round(top + r * s + s), s, s);
              }
            }
          }
        }
        x += glyphW + gap;
      }
    };

    const drawPipe = (x: number, gapCenter: number, gapSize: number) => {
      const top = gapCenter - gapSize / 2;
      const bottom = gapCenter + gapSize / 2;
      const w = D.pipeWidth;
      const body = "#73bf2e";
      const dark = "#558a22";
      const light = "#a7e05a";
      const drawSeg = (sy: number, sh: number) => {
        px(x, sy, w, sh, body);
        px(x, sy, 5, sh, light); // highlight stanga
        px(x + w - 7, sy, 7, sh, dark); // umbra dreapta
        px(x, sy, w, sh, body === body ? body : body); // no-op keep
      };
      // segment sus
      drawSeg(0, top);
      // segment jos
      drawSeg(bottom, WORLD_H - GROUND_H - bottom);
      // capace
      const capH = 14;
      const cap = (cy: number) => {
        px(x - 4, cy, w + 8, capH, body);
        px(x - 4, cy, 6, capH, light);
        px(x + w - 2, cy, 6, capH, dark);
        px(x - 4, cy + capH - 4, w + 8, 4, dark);
      };
      cap(top - capH);
      cap(bottom);
    };

    const render = () => {
      // ---- buffer logic ----
      const sky = bc.createLinearGradient(0, 0, 0, WORLD_H);
      sky.addColorStop(0, "#4ec0ca");
      sky.addColorStop(1, "#bfe9ec");
      bc.fillStyle = sky;
      bc.fillRect(0, 0, WORLD_W, WORLD_H);

      // nori pixel parallax
      bc.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 4; i++) {
        let cxp = (i * 90 - (groundScroll * 0.3) % (WORLD_W + 60));
        cxp = ((cxp % (WORLD_W + 60)) + (WORLD_W + 60)) % (WORLD_W + 60) - 30;
        const cyp = 60 + (i % 2) * 40;
        px(cxp, cyp, 34, 12, "rgba(255,255,255,0.85)");
        px(cxp + 8, cyp - 8, 22, 10, "rgba(255,255,255,0.85)");
      }

      for (const p of sim.pipes) drawPipe(p.x, p.gapCenter, p.gapSize);

      // sol scrollabil
      const gy = WORLD_H - GROUND_H;
      px(0, gy, WORLD_W, GROUND_H, "#ded895");
      px(0, gy, WORLD_W, 8, "#73bf2e");
      px(0, gy + 8, WORLD_W, 4, "#5a9e22");
      const stripeW = 14;
      for (let x = -((groundScroll) % (stripeW * 2)); x < WORLD_W; x += stripeW * 2) {
        px(x, gy + 12, stripeW, GROUND_H - 12, "#d4cb82");
      }

      // pasarea (logo pixelat) cu rotatie discreta
      const r = D.playerRadius;
      const angle = Math.max(-0.4, Math.min(0.9, sim.vy * 0.07)) +
        (flapAnim > 0 ? -0.25 : 0);
      bc.save();
      bc.translate(D.playerX, sim.y);
      bc.rotate(angle);
      if (logoReady) {
        bc.imageSmoothingEnabled = false;
        bc.drawImage(logoBuf, -r, -r, r * 2, r * 2);
        // contur retro
        bc.strokeStyle = "#2a1404";
        bc.lineWidth = 1;
        bc.strokeRect(-r, -r, r * 2, r * 2);
      } else {
        bc.fillStyle = "#feba17";
        bc.fillRect(-r, -r, r * 2, r * 2);
        bc.fillStyle = "#2a1404";
        bc.fillRect(r - 8, -6, 4, 4);
      }
      bc.restore();

      // scor pixel sus
      if (started) drawNumber(String(sim.score), WORLD_W / 2, 36, 6);

      // ---- compun pe ecran ----
      // fundal full-screen (cer + sol pe toata latimea pentru senzatie fullscreen)
      const fsky = ctx.createLinearGradient(0, 0, 0, vh);
      fsky.addColorStop(0, "#4ec0ca");
      fsky.addColorStop(1, "#bfe9ec");
      ctx.fillStyle = fsky;
      ctx.fillRect(0, 0, vw, vh);
      // sol pe toata latimea, aliniat cu podeaua terenului centrat
      const groundTopScreen = dy + (WORLD_H - GROUND_H) * scale;
      ctx.fillStyle = "#ded895";
      ctx.fillRect(0, groundTopScreen, vw, vh - groundTopScreen);
      ctx.fillStyle = "#73bf2e";
      ctx.fillRect(0, groundTopScreen, vw, Math.max(2, 8 * scale));

      const sx = (Math.random() - 0.5) * shake;
      const sy = (Math.random() - 0.5) * shake;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buf, dx + sx, dy + sy, WORLD_W * scale, WORLD_H * scale);

      // scanlines CRT subtile
      ctx.fillStyle = "rgba(0,0,0,0.06)";
      for (let y = 0; y < vh; y += 3) ctx.fillRect(0, y, vw, 1);
      // vigneta
      const vig = ctx.createRadialGradient(vw / 2, vh / 2, vh * 0.3, vw / 2, vh / 2, vh * 0.75);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.25)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);
    };

    const frame = (now: number) => {
      acc += now - last;
      last = now;
      while (acc >= TICK_MS && sim.alive && started) {
        const doFlap = pendingFlap;
        if (doFlap) {
          flapTicks.push(sim.tick + 1);
          pendingFlap = false;
        }
        stepSim(sim, doFlap);
        groundScroll +=
          Math.min(D.speedMax, D.speedStart + sim.score * D.speedRampPerPoint);
        if (flapAnim > 0) flapAnim -= 1;
        if (sim.score > lastScore) {
          lastScore = sim.score;
          onScoreRef.current(sim.score);
          shake = 3;
        }
        if (!sim.alive) {
          deathAt = now;
          shake = 14;
        }
        acc -= TICK_MS;
      }
      if (!started) acc = 0;
      shake *= 0.86;
      render();
      if (!sim.alive && !reported && now - deathAt > DEATH_FREEZE_MS) {
        reported = true;
        onGameOverRef.current(flapTicks, sim.score);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("orientationchange", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("touchstart", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [seed, logoSrc]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 h-[100dvh] w-full touch-none select-none"
      style={{ touchAction: "none", imageRendering: "pixelated" }}
    />
  );
}
