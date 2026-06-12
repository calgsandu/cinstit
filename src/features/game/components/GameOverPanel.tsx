"use client";

import Link from "next/link";

export type RewardInfo = {
  tipPremiu: "discount_procent" | "discount_fix" | "produs";
  valoare: string | null;
  scorMinim: number;
} | null;

export type ClaimState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "claimed"; cod: string; expiraLa: string }
  | { status: "error"; message: string };

function rewardLabel(reward: NonNullable<RewardInfo>): string {
  if (reward.tipPremiu === "discount_procent") {
    return `${Number(reward.valoare)}% reducere la următoarea comandă`;
  }
  if (reward.tipPremiu === "discount_fix") {
    return `${Number(reward.valoare)} MDL reducere la următoarea comandă`;
  }
  return "un produs gratuit";
}

type Props = {
  score: number;
  reward: RewardInfo;
  minThreshold: number | null;
  isAuthenticated: boolean;
  claimState: ClaimState;
  onClaim: () => void;
  onRetry: () => void;
};

export function GameOverPanel({
  score,
  reward,
  minThreshold,
  isAuthenticated,
  claimState,
  onClaim,
  onRetry,
}: Props) {
  return (
    <div className="mx-auto w-full max-w-[430px] rounded-[1.5rem] border border-cinstit-brown/10 bg-white/80 p-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/72">
        Scor validat
      </p>
      <p className="mt-1 text-5xl font-bold text-cinstit-brown">{score}</p>

      {reward ? (
        <div className="mt-4 space-y-3">
          <p className="text-base leading-6 text-cinstit-browndeschis/90">
            Ai câștigat <strong>{rewardLabel(reward)}</strong>!
          </p>
          {claimState.status === "claimed" ? (
            <div className="rounded-[1.1rem] border border-cinstit-brown/15 bg-cinstit-secondary/55 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.14em] text-cinstit-browndeschis/72">
                Codul tău
              </p>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(claimState.cod)}
                className="mt-1 font-mono text-lg font-bold text-cinstit-brown"
                title="Apasă pentru a copia"
              >
                {claimState.cod}
              </button>
              <p className="mt-1 text-xs text-cinstit-browndeschis/72">
                Valabil până la{" "}
                {new Date(claimState.expiraLa).toLocaleDateString("ro-RO")}. Îl
                introduci la checkout.
              </p>
            </div>
          ) : isAuthenticated ? (
            <button
              type="button"
              onClick={onClaim}
              disabled={claimState.status === "pending"}
              className="w-full rounded-full bg-cinstit-brown px-6 py-3 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {claimState.status === "pending"
                ? "Se revendică..."
                : "Revendică premiul"}
            </button>
          ) : (
            <Link
              href="/account"
              className="block w-full rounded-full bg-cinstit-brown px-6 py-3 font-semibold text-white transition hover:opacity-90"
            >
              Autentifică-te pentru premiu
            </Link>
          )}
          {claimState.status === "error" ? (
            <p className="text-sm text-red-700">{claimState.message}</p>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 text-base leading-6 text-cinstit-browndeschis/82">
          {minThreshold !== null
            ? `Atinge ${minThreshold} puncte pentru un premiu.`
            : "Momentan nu sunt premii active — dar recordul rămâne!"}
        </p>
      )}

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 w-full rounded-full border border-cinstit-brown/20 px-6 py-3 font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary/55"
      >
        Mai joacă o dată
      </button>
    </div>
  );
}
