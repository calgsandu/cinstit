"use client";

import { useCallback, useState } from "react";
import { GameCanvas } from "./GameCanvas";
import {
  GameOverPanel,
  type ClaimState,
  type RewardInfo,
} from "./GameOverPanel";

type Session = { id: number; seed: string };

type Phase =
  | { name: "idle" }
  | { name: "loading" }
  | { name: "playing"; session: Session }
  | { name: "finishing" }
  | { name: "over"; sessionId: number; score: number; reward: RewardInfo }
  | { name: "error"; message: string };

async function readError(res: Response): Promise<string> {
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  return data?.error ?? "A apărut o eroare. Încearcă din nou.";
}

type Props = {
  isAuthenticated: boolean;
  logoSrc: string;
  minThreshold: number | null;
};

export function GameShell({ isAuthenticated, logoSrc, minThreshold }: Props) {
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [claimState, setClaimState] = useState<ClaimState>({ status: "idle" });

  const startGame = useCallback(async () => {
    setPhase({ name: "loading" });
    setClaimState({ status: "idle" });
    try {
      const res = await fetch("/api/game/session", { method: "POST" });
      if (!res.ok) {
        setPhase({ name: "error", message: await readError(res) });
        return;
      }
      const session = (await res.json()) as Session;
      setPhase({ name: "playing", session });
    } catch {
      setPhase({ name: "error", message: "Conexiunea a eșuat. Încearcă din nou." });
    }
  }, []);

  const handleGameOver = useCallback(
    async (sessionId: number, flapTicks: number[]) => {
      setPhase({ name: "finishing" });
      try {
        const res = await fetch(`/api/game/session/${sessionId}/finish`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ flapTicks }),
        });
        if (!res.ok) {
          setPhase({ name: "error", message: await readError(res) });
          return;
        }
        const data = (await res.json()) as { score: number; reward: RewardInfo };
        setPhase({ name: "over", sessionId, score: data.score, reward: data.reward });
      } catch {
        setPhase({ name: "error", message: "Conexiunea a eșuat. Încearcă din nou." });
      }
    },
    [],
  );

  const handleClaim = useCallback(async () => {
    if (phase.name !== "over") return;
    setClaimState({ status: "pending" });
    try {
      const res = await fetch(`/api/game/session/${phase.sessionId}/claim`, {
        method: "POST",
      });
      if (!res.ok) {
        setClaimState({ status: "error", message: await readError(res) });
        return;
      }
      const data = (await res.json()) as { cod: string; expiraLa: string };
      setClaimState({ status: "claimed", cod: data.cod, expiraLa: data.expiraLa });
    } catch {
      setClaimState({
        status: "error",
        message: "Conexiunea a eșuat. Încearcă din nou.",
      });
    }
  }, [phase]);

  if (phase.name === "idle" || phase.name === "loading" || phase.name === "error") {
    return (
      <div className="mx-auto w-full max-w-[430px] rounded-[1.5rem] border border-cinstit-brown/10 bg-white/80 p-8 text-center">
        <p className="text-base leading-6 text-cinstit-browndeschis/82">
          Zboară printre obstacole cu logo-ul e-Cinstit. Un singur tap (sau
          Space) = un fâlfâit. E greu — fiecare punct contează.
        </p>
        {phase.name === "error" ? (
          <p className="mt-3 text-sm text-red-700">{phase.message}</p>
        ) : null}
        <button
          type="button"
          onClick={startGame}
          disabled={phase.name === "loading"}
          className="mt-6 w-full rounded-full bg-cinstit-brown px-6 py-3 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {phase.name === "loading" ? "Se pregătește..." : "Începe jocul"}
        </button>
      </div>
    );
  }

  if (phase.name === "playing") {
    const session = phase.session;
    return (
      <GameCanvas
        seed={session.seed}
        logoSrc={logoSrc}
        onGameOver={(flapTicks) => void handleGameOver(session.id, flapTicks)}
      />
    );
  }

  if (phase.name === "finishing") {
    return (
      <div className="mx-auto w-full max-w-[430px] rounded-[1.5rem] border border-cinstit-brown/10 bg-white/80 p-8 text-center">
        <p className="text-base text-cinstit-browndeschis/82">
          Se validează scorul...
        </p>
      </div>
    );
  }

  return (
    <GameOverPanel
      score={phase.score}
      reward={phase.reward}
      minThreshold={minThreshold}
      isAuthenticated={isAuthenticated}
      claimState={claimState}
      onClaim={() => void handleClaim()}
      onRetry={() => void startGame()}
    />
  );
}
