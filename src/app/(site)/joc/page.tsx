import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { jocReguliPremii, setariStorefront } from "@/lib/db/schema";
import { getLeaderboard } from "@/features/game/server/leaderboard";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { GameShell } from "@/features/game/components/GameShell";

export const metadata: Metadata = {
  title: "Joacă și câștigă",
  description:
    "Mini-jocul e-Cinstit: zboară printre obstacole și câștigă discounturi sau produse.",
  alternates: { canonical: "/joc" },
};

export const dynamic = "force-dynamic";

export default async function GamePage() {
  const [settings] = await db
    .select({ jocActiv: setariStorefront.jocActiv })
    .from(setariStorefront)
    .limit(1);
  if (!settings?.jocActiv) notFound();

  const [leaderboard, userId, thresholds] = await Promise.all([
    getLeaderboard(5),
    getAuthenticatedUserId(),
    db
      .select({ scorMinim: jocReguliPremii.scorMinim })
      .from(jocReguliPremii)
      .where(
        and(
          eq(jocReguliPremii.esteActiva, true),
          isNull(jocReguliPremii.deletedAt),
        ),
      )
      .orderBy(asc(jocReguliPremii.scorMinim))
      .limit(1),
  ]);
  const minThreshold = thresholds[0]?.scorMinim ?? null;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <div className="text-center">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/72 sm:section-kicker">
          Mini-joc cu premii
        </p>
        <h1 className="mt-1 text-[clamp(2rem,6vw,2.6rem)] font-semibold leading-[1.02] text-cinstit-brown">
          Joacă și câștigă
        </h1>
        <p className="mx-auto mt-3 max-w-[34rem] text-sm leading-7 text-cinstit-browndeschis/82 sm:text-base sm:leading-6">
          Ține logo-ul în aer, treci printre obstacole și adună puncte.
          {minThreshold !== null
            ? ` De la ${minThreshold} puncte primești premii reale: discounturi sau produse.`
            : ""}
        </p>
      </div>

      <div className="mt-8">
        <GameShell
          isAuthenticated={Boolean(userId)}
          logoSrc="/logo.png"
          minThreshold={minThreshold}
        />
      </div>

      {leaderboard.length > 0 ? (
        <section className="mx-auto mt-10 w-full max-w-[430px]">
          <h2 className="text-center text-sm font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/72">
            Top scoruri
          </h2>
          <ol className="mt-3 space-y-2">
            {leaderboard.map((entry, index) => (
              <li
                key={`${entry.name}-${index}`}
                className="flex items-center justify-between rounded-[1.1rem] border border-cinstit-brown/10 bg-white/70 px-4 py-2.5"
              >
                <span className="flex items-center gap-3 text-sm text-cinstit-brown">
                  <span className="w-5 text-center font-bold text-cinstit-browndeschis/72">
                    {index + 1}
                  </span>
                  {entry.name}
                </span>
                <span className="font-bold text-cinstit-brown">{entry.score}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <p className="mx-auto mt-8 max-w-[34rem] text-center text-xs leading-5 text-cinstit-browndeschis/72">
        Scorurile sunt validate pe server. Premiile se revendică doar cu cont,
        maximum un premiu pe zi, iar codurile se folosesc la checkout.
      </p>
    </main>
  );
}
