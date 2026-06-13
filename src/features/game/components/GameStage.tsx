"use client";

import { useCallback, useRef, useState } from "react";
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
  return data?.error ?? "EROARE. INCEARCA DIN NOU.";
}

function rewardLabel(reward: NonNullable<RewardInfo>): string {
  if (reward.tipPremiu === "discount_procent")
    return `${Number(reward.valoare)}% REDUCERE`;
  if (reward.tipPremiu === "discount_fix")
    return `${Number(reward.valoare)} MDL REDUCERE`;
  return "UN PRODUS GRATUIT";
}

// Stil retro: monospace gros, majuscule, contururi dure.
const PIXEL = { fontFamily: '"Courier New", ui-monospace, monospace' } as const;

type Props = {
  isAuthenticated: boolean;
  logoSrc: string;
  minThreshold: number | null;
  leaderboard: LeaderboardEntry[];
};

export function GameStage({
  isAuthenticated,
  logoSrc,
  minThreshold,
  leaderboard,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [claimState, setClaimState] = useState<ClaimState>({ status: "idle" });
  const [, setLiveScore] = useState(0);

  // Fullscreen e doar "nice to have". Fire-and-forget: NU blocheaza niciodata
  // pornirea jocului (pe iOS requestFullscreen lipseste/esueaza pe div).
  const requestFs = useCallback(() => {
    const el = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const req = el?.requestFullscreen ?? el?.webkitRequestFullscreen;
    if (el && req && !document.fullscreenElement) {
      try {
        const p = req.call(el);
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {
        /* ignorat — ramane fixed inset-0 */
      }
    }
  }, []);

  const exitFs = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  const startGame = useCallback(() => {
    setClaimState({ status: "idle" });
    setLiveScore(0);
    requestFs(); // fire-and-forget
    setPhase({ name: "loading" });
    void (async () => {
      try {
        const res = await fetch("/api/game/session", { method: "POST" });
        if (!res.ok) {
          setPhase({ name: "error", message: await readError(res) });
          return;
        }
        const session = (await res.json()) as Session;
        setPhase({ name: "playing", session });
      } catch {
        setPhase({ name: "error", message: "CONEXIUNE ESUATA." });
      }
    })();
  }, [requestFs]);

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
        setPhase({ name: "error", message: "CONEXIUNE ESUATA." });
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
      setClaimState({ status: "error", message: "CONEXIUNE ESUATA." });
    }
  }, [phase]);

  const panelClass =
    "border-4 border-[#2a1404] bg-[#ded895] shadow-[6px_6px_0_0_#2a1404]";
  const btnPrimary =
    "touch-manipulation cursor-pointer select-none border-4 border-[#2a1404] bg-[#73bf2e] px-8 py-3 font-bold uppercase tracking-wider text-[#2a1404] shadow-[4px_4px_0_0_#2a1404] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_#2a1404]";
  const btnGhost =
    "touch-manipulation cursor-pointer select-none border-4 border-[#2a1404] bg-[#f8f4e1] px-6 py-3 font-bold uppercase tracking-wider text-[#2a1404] shadow-[4px_4px_0_0_#2a1404] transition active:translate-x-[2px] active:translate-y-[2px]";

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 h-[100dvh] overflow-hidden bg-[#4ec0ca] text-[#2a1404]"
      style={PIXEL}
    >
      <Link
        href="/"
        onClick={exitFs}
        className="absolute left-3 top-3 z-30 inline-flex touch-manipulation items-center gap-1.5 border-2 border-[#2a1404] bg-[#f8f4e1]/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2a1404] shadow-[3px_3px_0_0_#2a1404]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Site
      </Link>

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
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg,#4ec0ca 0%,#bfe9ec 78%,#ded895 78%,#ded895 100%)",
          }}
        />
      )}

      {/* INTRO */}
      {(phase.name === "intro" ||
        phase.name === "loading" ||
        phase.name === "error") && (
        <div className="absolute inset-0 z-20 overflow-y-auto overscroll-contain">
          <div className="flex min-h-full w-full items-start justify-center px-5 pb-[calc(2rem_+_env(safe-area-inset-bottom))] pt-[calc(2rem_+_env(safe-area-inset-top))] sm:items-center">
          <div className="w-full max-w-md text-center">
            <h1 className="text-[clamp(2.2rem,8vw,3.4rem)] font-black uppercase leading-none tracking-tight text-[#f8f4e1] [text-shadow:4px_4px_0_#2a1404]">
              FLAPPY
              <br />
              <span className="text-[#73bf2e] [text-shadow:4px_4px_0_#2a1404]">
                CINSTIT
              </span>
            </h1>

            <div className={`mx-auto mt-7 max-w-sm p-5 text-left ${panelClass}`}>
              <p className="text-sm font-bold uppercase leading-6 tracking-wide">
                TAP / SPACE = ZBOR.
                <br />
                Tevile se string. Viteza creste.
                <br />
                E aproape imposibil.
                {minThreshold !== null
                  ? ` ${minThreshold}+ puncte = PREMIU.`
                  : ""}
              </p>
            </div>

            {phase.name === "error" && (
              <p className="mt-4 border-2 border-[#c21807] bg-[#c21807]/15 px-4 py-2 text-sm font-bold uppercase text-[#c21807]">
                {phase.message}
              </p>
            )}

            <button
              type="button"
              onClick={() => void startGame()}
              disabled={phase.name === "loading"}
              className={`mt-8 inline-flex items-center gap-2 text-lg ${btnPrimary} disabled:opacity-60`}
            >
              {phase.name === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> START...
                </>
              ) : (
                "JOACA"
              )}
            </button>

            {leaderboard.length > 0 && (
              <div className={`mx-auto mt-8 max-w-xs p-4 ${panelClass}`}>
                <p className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest">
                  <Trophy className="h-3.5 w-3.5" /> TOP
                </p>
                <ol className="mt-3 space-y-1">
                  {leaderboard.map((entry, index) => (
                    <li
                      key={`${entry.name}-${index}`}
                      className="flex items-center justify-between border-b-2 border-dotted border-[#2a1404]/40 pb-1 text-sm font-bold uppercase"
                    >
                      <span className="truncate">
                        {index + 1}. {entry.name}
                      </span>
                      <span>{entry.score}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {/* FINISHING */}
      {phase.name === "finishing" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex items-center gap-3 font-bold uppercase tracking-wider text-[#2a1404]">
            <Loader2 className="h-5 w-5 animate-spin" /> SE VALIDEAZA...
          </div>
        </div>
      )}

      {/* GAME OVER */}
      {phase.name === "over" && (
        <div className="absolute inset-0 z-20 overflow-y-auto overscroll-contain">
          <div className="flex min-h-full w-full items-start justify-center px-5 pb-[calc(2rem_+_env(safe-area-inset-bottom))] pt-[calc(2rem_+_env(safe-area-inset-top))] sm:items-center">
          <div className={`w-full max-w-sm p-7 text-center ${panelClass}`}>
            <p className="text-xs font-black uppercase tracking-[0.25em]">
              GAME OVER
            </p>
            <p className="mt-1 text-6xl font-black text-[#c21807] [text-shadow:3px_3px_0_#2a1404]">
              {phase.score}
            </p>

            {phase.reward ? (
              <div className="mt-5 space-y-3">
                <p className="text-sm font-bold uppercase">
                  AI CASTIGAT {rewardLabel(phase.reward)}!
                </p>
                {claimState.status === "claimed" ? (
                  <div className="border-4 border-[#2a1404] bg-[#f8f4e1] px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em]">
                      CODUL TAU
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void navigator.clipboard?.writeText(claimState.cod)
                      }
                      className="mt-1 inline-flex items-center gap-2 font-mono text-xl font-black text-[#2a1404]"
                      title="Copiaza codul"
                    >
                      {claimState.cod}
                      <Copy className="h-4 w-4" />
                    </button>
                    <p className="mt-1 text-[11px] font-bold uppercase">
                      VALABIL PANA LA{" "}
                      {new Date(claimState.expiraLa).toLocaleDateString("ro-RO")}
                    </p>
                  </div>
                ) : isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => void handleClaim()}
                    disabled={claimState.status === "pending"}
                    className={`w-full ${btnPrimary} disabled:opacity-60`}
                  >
                    {claimState.status === "pending"
                      ? "SE REVENDICA..."
                      : "REVENDICA"}
                  </button>
                ) : (
                  <Link
                    href="/account"
                    onClick={exitFs}
                    className={`block w-full text-center ${btnPrimary}`}
                  >
                    AUTENTIFICA-TE
                  </Link>
                )}
                {claimState.status === "error" && (
                  <p className="text-sm font-bold uppercase text-[#c21807]">
                    {claimState.message}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm font-bold uppercase">
                {minThreshold !== null
                  ? `ATINGE ${minThreshold} PUNCTE PENTRU PREMIU`
                  : "RECORDUL TAU E SALVAT!"}
              </p>
            )}

            <button
              type="button"
              onClick={() => void startGame()}
              className={`mt-5 w-full ${btnGhost}`}
            >
              INCA O DATA
            </button>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
