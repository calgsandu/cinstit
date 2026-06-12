import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { jocSesiuni } from "@/lib/db/schema";
import { runReplay } from "@/features/game/engine/replay";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

const SESSION_TTL_MS = 10 * 60 * 1000;

export async function createGameSession() {
  const userId = await getAuthenticatedUserId();
  const [session] = await db
    .insert(jocSesiuni)
    .values({
      userId,
      seed: randomUUID(),
      expiraLa: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    })
    .returning({ id: jocSesiuni.id, seed: jocSesiuni.seed });
  if (!session) throw new Error("Nu s-a putut crea sesiunea de joc.");
  return session;
}

export type FinishResult =
  | { ok: true; score: number }
  | { ok: false; status: number; message: string };

export async function finishGameSession(
  sessionId: number,
  flapTicks: number[],
): Promise<FinishResult> {
  const userId = await getAuthenticatedUserId();
  const [session] = await db
    .select()
    .from(jocSesiuni)
    .where(eq(jocSesiuni.id, sessionId))
    .limit(1);
  if (!session) {
    return { ok: false, status: 404, message: "Sesiune inexistentă." };
  }
  if (session.status !== "activa") {
    return { ok: false, status: 409, message: "Sesiunea a fost deja finalizată." };
  }
  if ((session.userId ?? null) !== userId) {
    return { ok: false, status: 403, message: "Sesiunea nu îți aparține." };
  }
  const now = new Date().toISOString();
  if (new Date(session.expiraLa).getTime() < Date.now()) {
    await db
      .update(jocSesiuni)
      .set({ status: "respinsa", finishedAt: now })
      .where(and(eq(jocSesiuni.id, sessionId), eq(jocSesiuni.status, "activa")));
    return { ok: false, status: 409, message: "Sesiune expirată — joacă din nou." };
  }
  const replay = runReplay(session.seed, flapTicks);
  if (!replay.ok) {
    await db
      .update(jocSesiuni)
      .set({ status: "respinsa", finishedAt: now })
      .where(and(eq(jocSesiuni.id, sessionId), eq(jocSesiuni.status, "activa")));
    return { ok: false, status: 422, message: "Scor invalid." };
  }
  const updated = await db
    .update(jocSesiuni)
    .set({ status: "validata", scor: replay.score, finishedAt: now })
    .where(and(eq(jocSesiuni.id, sessionId), eq(jocSesiuni.status, "activa")))
    .returning({ id: jocSesiuni.id });
  if (updated.length === 0) {
    return { ok: false, status: 409, message: "Sesiunea a fost deja finalizată." };
  }
  return { ok: true, score: replay.score };
}
