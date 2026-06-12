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

type Props = {
  seed: string;
  logoSrc: string;
  onGameOver: (flapTicks: number[], finalScore: number) => void;
};

export function GameCanvas({ seed, logoSrc, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onGameOverRef = useRef(onGameOver);

  useEffect(() => {
    onGameOverRef.current = onGameOver;
  }, [onGameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WORLD_W * dpr;
    canvas.height = WORLD_H * dpr;
    ctx.scale(dpr, dpr);

    const logo = new Image();
    logo.src = logoSrc;

    const sim: SimState = createSim(seed);
    const flapTicks: number[] = [];
    let pendingFlap = false;
    let started = false;
    let reported = false;
    let raf = 0;
    let acc = 0;
    let last = performance.now();

    const flap = () => {
      started = true;
      pendingFlap = true;
    };
    const onPointer = (event: PointerEvent) => {
      event.preventDefault();
      flap();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        flap();
      }
    };
    canvas.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);

    const draw = () => {
      ctx.fillStyle = "#fdf6ec";
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.fillStyle = "#4e1f00";
      for (const p of sim.pipes) {
        const top = p.gapCenter - p.gapSize / 2;
        const bottom = p.gapCenter + p.gapSize / 2;
        ctx.fillRect(p.x, 0, D.pipeWidth, top);
        ctx.fillRect(p.x, bottom, D.pipeWidth, WORLD_H - bottom);
      }
      const r = D.playerRadius;
      if (logo.complete && logo.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(D.playerX, sim.y, r + 2, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(D.playerX, sim.y, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logo, D.playerX - r, sim.y - r, r * 2, r * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = "#b45309";
        ctx.beginPath();
        ctx.arc(D.playerX, sim.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#4e1f00";
      ctx.font = "bold 42px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(String(sim.score), WORLD_W / 2, 70);
      if (!started) {
        ctx.font = "600 20px system-ui";
        ctx.fillText("Apasă pentru a zbura", WORLD_W / 2, WORLD_H / 2 - 80);
      }
    };

    const frame = (now: number) => {
      acc += now - last;
      last = now;
      // Timestep fix: simularea avanseaza in ticks identice cu serverul,
      // indiferent de framerate-ul de redare.
      while (acc >= TICK_MS && sim.alive && started) {
        const doFlap = pendingFlap;
        if (doFlap) {
          flapTicks.push(sim.tick + 1);
          pendingFlap = false;
        }
        stepSim(sim, doFlap);
        acc -= TICK_MS;
      }
      if (!started) acc = 0;
      draw();
      if (!sim.alive && !reported) {
        reported = true;
        onGameOverRef.current(flapTicks, sim.score);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [seed, logoSrc]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: "100%",
        maxWidth: WORLD_W,
        aspectRatio: `${WORLD_W}/${WORLD_H}`,
        touchAction: "none",
      }}
      className="mx-auto rounded-[1.5rem] border border-cinstit-brown/10 shadow-[0_24px_48px_-32px_rgba(78,31,0,0.4)] select-none"
    />
  );
}
