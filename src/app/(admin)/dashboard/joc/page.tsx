import { getGameAdminSnapshot } from "@/features/admin-game/server/game-admin";
import { GameAdminClient } from "@/features/admin-game/components/GameAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminGamePage() {
  const snapshot = await getGameAdminSnapshot();
  return <GameAdminClient initial={snapshot} />;
}
