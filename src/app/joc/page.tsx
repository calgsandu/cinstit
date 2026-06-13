import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { jocReguliPremii, setariStorefront } from "@/lib/db/schema";
import { getLeaderboard } from "@/features/game/server";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { GameStage } from "@/features/game";

export const metadata: Metadata = {
  title: "Zborul Cinstit — joacă și câștigă",
  description:
    "Mini-jocul e-Cinstit: zbor brutal printre obstacole. Scoruri mari = discounturi și produse reale.",
  alternates: { canonical: "/joc" },
  robots: { index: true, follow: true },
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
    <GameStage
      isAuthenticated={Boolean(userId)}
      logoSrc="/logo.png"
      minThreshold={minThreshold}
      leaderboard={leaderboard}
    />
  );
}
