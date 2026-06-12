import { getGameAdminSnapshot, GameAdminClient } from "@/features/admin-game";

export const dynamic = "force-dynamic";

export default async function AdminGamePage() {
  const snapshot = await getGameAdminSnapshot();
  return <GameAdminClient initial={snapshot} />;
}
