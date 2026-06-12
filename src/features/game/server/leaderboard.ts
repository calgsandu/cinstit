import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { jocSesiuni } from "@/lib/db/schema";
import { getNeonUserById } from "@/lib/server/neon-auth-users";

export type LeaderboardEntry = { name: string; score: number };

export async function getLeaderboard(limit = 5): Promise<LeaderboardEntry[]> {
  const rows = await db
    .select({ userId: jocSesiuni.userId, scor: jocSesiuni.scor })
    .from(jocSesiuni)
    .where(and(eq(jocSesiuni.status, "validata"), isNotNull(jocSesiuni.scor)))
    .orderBy(desc(jocSesiuni.scor))
    .limit(limit);
  return Promise.all(
    rows.map(async (row) => {
      if (!row.userId) return { name: "Anonim", score: row.scor ?? 0 };
      const user = await getNeonUserById(row.userId).catch(() => null);
      const name =
        user?.name?.trim() || user?.email?.split("@")[0] || "Jucător";
      return { name, score: row.scor ?? 0 };
    }),
  );
}
