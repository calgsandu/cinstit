"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, Loader2, Trophy } from "lucide-react";
import { GameCanvas } from "./GameCanvas";

export type RewardInfo = {
  tipPremiu: "discount_procent" | "discount_fix" | "produs";
  valoare: string | null;
  scorMinim: number;
} | null;

type LeaderboardEntry = { name: string; score: number };

type Session = { id: number; seed: string };

type ClaimState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "claimed"; cod: string; expiraLa: string }
  | { status: "error"; message: string };

type Phase =
  | { name: "intro" }
  | { name: "loading" }
  | { name: "playing"; session: Session }
  | { name: "finishing" }
  | { name: "over"; sessionId: number; score: number; reward: RewardInfo }
  | { name: "error"; message: string };

async function readError(res: Response): Promise<string> {
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  return data?.error ?? "A apărut o eroare. Încearcă din nou.";
}

function rewardLabel(reward: NonNullable<RewardInfo>): string {
  if (reward.tipPremiu === "discount_procent")
    return `${Number(reward.valoare)}% reducere`;
  if (reward.tipPremiu === "discount_fix")
    return `${Number(reward.valoare)} MDL reducere`;
  return "un produs gratuit";
}

type Props = {
  isAuthenticated: boolean;
  logoSrc: string;
  minThreshold: number | null;
  leaderboard: LeaderboardEntry[];
};

const BackButton = () => (
  <Link
    href="/"
    className="absolute left-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3.5 py-2 text-xs font-semibold text-white/80 backdrop-blur transition hover:bg-black/50 hover:text-white"
  >
    <ArrowLeft className="h-3.5 w-3.5" />
    Înapoi la site
  </Link>
);

export function GameStage({
  isAuthenticated,
  logoSrc,
  minThreshold,
  leaderboard,
}: Props) {
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [claimState, setClaimState] = useState<ClaimState>({ status: "idle" });
  const [liveScore, setLiveScore] = useState(0);

  const startGame = useCallback(async () => {
    setPhase({ name: "loading" });
    setClaimState({ status: "idle" });
    setLiveScore(0);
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
        setPhase({
          name: "over",
          sessionId,
          score: data.score,
          reward: data.reward,
        });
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

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#180a01] text-white">
      <BackButton />

      {phase.name === "playing" ? (
        <GameCanvas
          seed={phase.session.seed}
          logoSrc={logoSrc}
          onScore={setLiveScore}
          onGameOver={(flapTicks) =>
            void handleGameOver(phase.session.id, flapTicks)
          }
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(254,186,23,0.12),transparent_60%),linear-gradient(180deg,#2a1404,#180a01)]"
        />
      )}

      {/* INTRO */}
      {(phase.name === "intro" ||
        phase.name === "loading" ||
        phase.name === "error") && (
        <div className="absolute inset-0 z-20 flex items-center justify-center px-5">
          <div className="w-full max-w-md text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#feba17]/80">
              e-Cinstit · Arcade
            </p>
            <h1 className="mt-3 text-[clamp(2.4rem,9vw,3.6rem)] font-black leading-none text-white">
              ZBORUL
              <br />
              <span className="text-[#feba17]">CINSTIT</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xs text-sm leading-6 text-white/65">
              Ține logo-ul în aer. Obstacolele se strâng, viteza crește. Foarte
              puțini ajung sus.
              {minThreshold !== null
                ? ` De la ${minThreshold} puncte câștigi premii reale.`
                : ""}
            </p>

            {phase.name === "error" && (
              <p className="mt-4 rounded-xl bg-[#c21807]/20 px-4 py-2 text-sm text-[#ffb3ab]">
                {phase.message}
              </p>
            )}

            <button
              type="button"
              onClick={() => void startGame()}
              disabled={phase.name === "loading"}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#feba17] px-10 py-4 text-base font-bold text-[#2a1404] shadow-[0_12px_40px_-12px_rgba(254,186,23,0.7)] transition hover:scale-[1.03] disabled:opacity-60"
            >
              {phase.name === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Se pregătește...
                </>
              ) : (
                "JOACĂ"
              )}
            </button>

            {leaderboard.length > 0 && (
              <div className="mx-auto mt-10 max-w-xs">
                <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
                  <Trophy className="h-3.5 w-3.5" /> Top scoruri
                </p>
                <ol className="mt-3 space-y-1.5">
                  {leaderboard.map((entry, index) => (
                    <li
                      key={`${entry.name}-${index}`}
                      className="flex items-center justify-between rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm"
                    >
                      <span className="truncate text-white/80">
                        <span className="mr-2 font-bold text-[#feba17]/80">
                          {index + 1}
                        </span>
                        {entry.name}
                      </span>
                      <span className="font-bold text-[#feba17]">
                        {entry.score}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FINISHING */}
      {phase.name === "finishing" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex items-center gap-3 text-white/70">
            <Loader2 className="h-5 w-5 animate-spin" /> Se validează scorul...
          </div>
        </div>
      )}

      {/* GAME OVER */}
      {phase.name === "over" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center px-5">
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-black/55 p-7 text-center backdrop-blur-md">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/45">
              Scor final
            </p>
            <p className="mt-1 text-7xl font-black text-[#feba17]">
              {phase.score}
            </p>

            {phase.reward ? (
              <div className="mt-5 space-y-3">
                <p className="text-base text-white/85">
                  Ai câștigat <strong>{rewardLabel(phase.reward)}</strong>!
                </p>
                {claimState.status === "claimed" ? (
                  <div className="rounded-2xl border border-[#feba17]/30 bg-[#feba17]/10 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-white/50">
                      Codul tău
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void navigator.clipboard?.writeText(claimState.cod)
                      }
                      className="mt-1 inline-flex items-center gap-2 font-mono text-xl font-bold text-[#feba17]"
                      title="Copiază codul"
                    >
                      {claimState.cod}
                      <Copy className="h-4 w-4" />
                    </button>
                    <p className="mt-1 text-xs text-white/50">
                      Valabil până la{" "}
                      {new Date(claimState.expiraLa).toLocaleDateString("ro-RO")}.
                      Îl introduci la checkout.
                    </p>
                  </div>
                ) : isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => void handleClaim()}
                    disabled={claimState.status === "pending"}
                    className="w-full rounded-full bg-[#feba17] px-6 py-3 font-bold text-[#2a1404] transition hover:scale-[1.02] disabled:opacity-60"
                  >
                    {claimState.status === "pending"
                      ? "Se revendică..."
                      : "Revendică premiul"}
                  </button>
                ) : (
                  <Link
                    href="/account"
                    className="block w-full rounded-full bg-[#feba17] px-6 py-3 font-bold text-[#2a1404] transition hover:scale-[1.02]"
                  >
                    Autentifică-te pentru premiu
                  </Link>
                )}
                {claimState.status === "error" && (
                  <p className="text-sm text-[#ffb3ab]">{claimState.message}</p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-white/65">
                {minThreshold !== null
                  ? `Atinge ${minThreshold} puncte pentru un premiu.`
                  : "Momentan nu sunt premii active — dar recordul rămâne!"}
              </p>
            )}

            <button
              type="button"
              onClick={() => void startGame()}
              className="mt-5 w-full rounded-full border border-white/15 px-6 py-3 font-semibold text-white/85 transition hover:bg-white/10"
            >
              Mai joacă o dată
            </button>
          </div>
        </div>
      )}

      {/* HUD live score during play handled inside canvas; keep liveScore ref alive */}
      <span className="sr-only">Scor curent: {liveScore}</span>
    </div>
  );
}
