"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Gift, Loader2, ShoppingCart } from "lucide-react";
import { toast } from "react-toastify";
import type { UserGameReward } from "@/features/game/server";
import { addCartItemAction } from "@/features/commerce/actions/cart";
import { buildRewardCartUrl } from "@/lib/payments/checkout-payment-method";
import {
  describeReward,
  effectiveRewardStatus,
  type GameRewardStatus,
} from "@/features/game/lib/reward-label";

const STATUS_LABEL: Record<GameRewardStatus, string> = {
  activ: "Activ",
  folosit: "Folosit",
  expirat: "Expirat",
};

const STATUS_CLASS: Record<GameRewardStatus, string> = {
  activ: "bg-cinstit-success/70 text-cinstit-brown",
  folosit: "bg-cinstit-brown/10 text-cinstit-brown/70",
  expirat: "bg-cinstit-red/12 text-cinstit-red",
};

export function RewardsPanel({ rewards }: { rewards: UserGameReward[] }) {
  const router = useRouter();
  const [copied, setCopied] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard?.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 1800);
    } catch {
      /* clipboard indisponibil */
    }
  };

  const addGiftToCart = async (reward: UserGameReward) => {
    if (reward.produse.length === 0) return;
    setAddingId(reward.id);
    try {
      for (const p of reward.produse) {
        await addCartItemAction(p.variantId, 1);
      }
      toast.success(
        reward.produse.length > 1
          ? "Cadourile au fost adăugate în coș."
          : "Cadoul a fost adăugat în coș.",
      );
      router.push(buildRewardCartUrl(reward.cod));
    } catch {
      toast.error("Nu am putut adăuga cadoul în coș. Încearcă din nou.");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/60 p-4 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)] sm:p-6">
      <div className="mb-4 border-b border-cinstit-brown/8 pb-5">
        <div className="flex items-start gap-3">
          <Gift className="mt-1 h-4 w-4 shrink-0 text-cinstit-brown/60 sm:h-5 sm:w-5" />
          <div className="min-w-0">
            <p className="section-kicker text-cinstit-browndeschis/72">
              Flappy Cinstit
            </p>
            <h2 className="text-xl font-semibold text-cinstit-brown sm:text-2xl">
              Premiile mele
            </h2>
            <p className="mt-1.5 max-w-none text-[13px] leading-5 text-cinstit-browndeschis/76 sm:text-sm sm:leading-6">
              Codurile câștigate în joc. Le aplici la checkout — nu trebuie să le
              ții minte.
            </p>
          </div>
        </div>
      </div>

      {rewards.length === 0 ? (
        <div className="rounded-[1.25rem] border border-dashed border-cinstit-brown/15 bg-white/50 px-5 py-8 text-center">
          <p className="text-sm text-cinstit-browndeschis/80">
            Încă nu ai premii. Joacă și câștigă coduri de reducere sau produse.
          </p>
          <Link
            href="/joc"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-cinstit-brown px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Joacă Flappy Cinstit
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {rewards.map((reward) => {
            const status = effectiveRewardStatus(reward.status, reward.expiraLa);
            const usable = status === "activ";
            return (
              <li
                key={reward.id}
                className="flex flex-col gap-3 rounded-[1.25rem] border border-cinstit-brown/10 bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-cinstit-brown">
                      {describeReward(reward)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${STATUS_CLASS[status]}`}
                    >
                      {STATUS_LABEL[status]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-cinstit-browndeschis/70">
                    {usable
                      ? `Valabil până la ${new Date(reward.expiraLa).toLocaleDateString("ro-RO")}`
                      : status === "folosit"
                        ? reward.comandaId
                          ? `Folosit la comanda #${reward.comandaId}`
                          : "Folosit"
                        : "Expirat"}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <code
                    className={`rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tracking-wider ${
                      usable
                        ? "border-cinstit-brown/20 bg-cinstit-secondary/60 text-cinstit-brown"
                        : "border-cinstit-brown/10 bg-cinstit-brown/5 text-cinstit-brown/50 line-through"
                    }`}
                  >
                    {reward.cod}
                  </code>
                  {usable ? (
                    <button
                      type="button"
                      onClick={() => void copy(reward.cod)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-cinstit-brown/15 bg-white px-3 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                      aria-label="Copiază codul"
                    >
                      {copied === reward.cod ? (
                        <>
                          <Check className="h-4 w-4" /> Copiat
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" /> Copiază
                        </>
                      )}
                    </button>
                  ) : null}
                  {usable &&
                  reward.tipPremiu === "produs" &&
                  reward.produse.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => void addGiftToCart(reward)}
                      disabled={addingId === reward.id}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cinstit-brown px-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                    >
                      {addingId === reward.id ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Se adaugă...
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-4 w-4" /> Adaugă în coș
                        </>
                      )}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
