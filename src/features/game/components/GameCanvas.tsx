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
const DEATH_FREEZE_MS = 750; // animatie de moarte inainte de raport

type Props = {
  seed: string;
  logoSrc: string;
  onScore: (score: number) => void;
  onGameOver: (flapTicks: number[], finalScore: number) => void;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
};

type Star = { x: number; y: number; r: number; layer: number };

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

    let vw = 0;
    let vh = 0;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;
    let dpr = 1;

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      scale = Math.min(vw / WORLD_W, vh / WORLD_H);
      offsetX = (vw - WORLD_W * scale) / 2;
      offsetY = (vh - WORLD_H * scale) / 2;
    };
    resize();
    window.addEventListener("resize", resize);

    // Stele de fundal (parallax pe 3 straturi). Pur vizual, nu afecteaza sim.
    const stars: Star[] = [];
    for (let i = 0; i < 90; i++) {
      const layer = i % 3;
      stars.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 0.6 + layer * 0.9 + Math.random() * 0.8,
        layer,
      });
    }

    const logo = new Image();
    logo.src = logoSrc;

    const sim: SimState = createSim(seed);
    const flapTicks: number[] = [];
    const particles: Particle[] = [];
    const trail: { x: number; y: number }[] = [];
    let pendingFlap = false;
    let started = false;
    let reported = false;
    let lastScore = 0;
    let scrollDist = 0;
    let shake = 0;
    let deathAt = 0;
    let raf = 0;
    let acc = 0;
    let last = performance.now();

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      palette: string[],
      speed: number,
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const sp = speed * (0.3 + Math.random() * 0.7);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * sp,
          vy: Math.sin(angle) * sp,
          life: 1,
          maxLife: 1,
          size: 2 + Math.random() * 4,
          color: palette[(Math.random() * palette.length) | 0],
        });
      }
    };

    const flap = () => {
      if (!sim.alive) return;
      started = true;
      pendingFlap = true;
    };
    const onPointer = (event: PointerEvent) => {
      event.preventDefault();
      flap();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        flap();
      }
    };
    canvas.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);

    const drawBackground = (t: number) => {
      // Cer cu gradient cald de noapte (brand-uri inchise).
      const sky = ctx.createLinearGradient(0, 0, 0, vh);
      sky.addColorStop(0, "#2a1404");
      sky.addColorStop(0.55, "#3a1c06");
      sky.addColorStop(1, "#180a01");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, vw, vh);

      // Aura difuza centrata pe player.
      const glowX = offsetX + D.playerX * scale;
      const glowY = offsetY + sim.y * scale;
      const aura = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, 260 * scale);
      aura.addColorStop(0, "rgba(254,186,23,0.10)");
      aura.addColorStop(1, "rgba(254,186,23,0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, vw, vh);

      // Stele parallax.
      for (const s of stars) {
        const speed = 0.2 + s.layer * 0.35;
        let sx = s.x - (scrollDist * speed) % WORLD_W;
        if (sx < 0) sx += WORLD_W;
        const px = offsetX + sx * scale;
        const py = offsetY + s.y * scale;
        const tw = 0.5 + 0.5 * Math.sin(t * 0.002 + s.x);
        ctx.globalAlpha = 0.25 + s.layer * 0.2 * tw;
        ctx.fillStyle = "#ffe6a6";
        ctx.beginPath();
        ctx.arc(px, py, s.r * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const drawPipe = (x: number, gapCenter: number, gapSize: number) => {
      const top = gapCenter - gapSize / 2;
      const bottom = gapCenter + gapSize / 2;
      const w = D.pipeWidth;
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, "#7a3b0c");
      grad.addColorStop(0.5, "#a85916");
      grad.addColorStop(1, "#6b3309");
      ctx.fillStyle = grad;
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetX = 4;
      // segment sus
      ctx.fillRect(x, 0, w, top);
      ctx.fillRect(x - 6, top - 26, w + 12, 26); // capac
      // segment jos
      ctx.fillRect(x, bottom, w, WORLD_H - bottom);
      ctx.fillRect(x - 6, bottom, w + 12, 26); // capac
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      // muchii luminoase
      ctx.fillStyle = "rgba(254,186,23,0.35)";
      ctx.fillRect(x, 0, 3, top);
      ctx.fillRect(x, bottom, 3, WORLD_H - bottom);
    };

    const drawWorld = (t: number) => {
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // bordura subtila a zonei de joc
      ctx.strokeStyle = "rgba(254,186,23,0.08)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, WORLD_W, WORLD_H);

      for (const p of sim.pipes) drawPipe(p.x, p.gapCenter, p.gapSize);

      // trail player
      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i];
        const a = (i / trail.length) * 0.4;
        ctx.globalAlpha = a;
        ctx.fillStyle = "#feba17";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, D.playerRadius * (0.4 + a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // particule (in spatiu logic)
      for (const part of particles) {
        ctx.globalAlpha = Math.max(0, part.life);
        ctx.fillStyle = part.color;
        ctx.beginPath();
        ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // player cu rotatie dupa viteza
      const r = D.playerRadius;
      const angle = Math.max(-0.5, Math.min(1.1, sim.vy * 0.06));
      ctx.save();
      ctx.translate(D.playerX, sim.y);
      ctx.rotate(angle);
      ctx.shadowColor = "rgba(254,186,23,0.7)";
      ctx.shadowBlur = sim.alive ? 22 : 6;
      if (logo.complete && logo.naturalWidth > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logo, -r, -r, r * 2, r * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = "#feba17";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.shadowBlur = 0;

      if (!started && sim.alive) {
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "600 26px system-ui";
        ctx.textAlign = "center";
        ctx.fillText("TAP / SPACE pentru a zbura", WORLD_W / 2, WORLD_H / 2 - 120);
        ctx.font = "400 18px system-ui";
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillText("e brutal — concentrare maximă", WORLD_W / 2, WORLD_H / 2 - 88);
      }
      ctx.restore();

      void t;
    };

    const drawHud = () => {
      ctx.fillStyle = "#feba17";
      ctx.font = "800 clamp(40px, 9vw, 78px) system-ui";
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 14;
      ctx.fillText(String(sim.score), vw / 2, Math.max(70, offsetY + 70));
      ctx.shadowBlur = 0;
    };

    const updateParticles = () => {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.life -= 0.02;
        if (p.life <= 0) particles.splice(i, 1);
      }
    };

    const frame = (now: number) => {
      acc += now - last;
      last = now;

      while (acc >= TICK_MS && sim.alive && started) {
        const doFlap = pendingFlap;
        if (doFlap) {
          flapTicks.push(sim.tick + 1);
          pendingFlap = false;
          spawnParticles(D.playerX, sim.y + D.playerRadius, 6, ["#feba17", "#ffd76a"], 3);
        }
        stepSim(sim, doFlap);
        scrollDist += sim.alive
          ? Math.min(D.speedMax, D.speedStart + sim.score * D.speedRampPerPoint)
          : 0;

        trail.push({ x: D.playerX, y: sim.y });
        if (trail.length > 12) trail.shift();

        if (sim.score > lastScore) {
          lastScore = sim.score;
          onScoreRef.current(sim.score);
          spawnParticles(D.playerX, sim.y, 18, ["#feba17", "#ffd76a", "#fff3cf"], 6);
          shake = 6;
        }
        if (!sim.alive) {
          deathAt = now;
          shake = 22;
          spawnParticles(
            D.playerX,
            sim.y,
            44,
            ["#feba17", "#c21807", "#ffd76a", "#ffffff"],
            10,
          );
        }
        acc -= TICK_MS;
      }
      if (!started) acc = 0;

      updateParticles();
      shake *= 0.88;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sx = (Math.random() - 0.5) * shake;
      const sy = (Math.random() - 0.5) * shake;
      ctx.save();
      ctx.translate(sx, sy);
      drawBackground(now);
      drawWorld(now);
      ctx.restore();
      drawHud();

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
      canvas.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [seed, logoSrc]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 h-full w-full touch-none select-none"
      style={{ touchAction: "none" }}
    />
  );
}
