import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getAccountData } from "@/features/account/server/account";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  const account = await getAccountData(userId);
  if (!account) {
    return NextResponse.json({ ok: false, message: "Date indisponibile." }, { status: 404 });
  }

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    notice:
      "Acesta este exportul datelor dvs. personale conform dreptului la portabilitate (Legea nr. 133/2011).",
    user: {
      id: account.user.id,
      email: account.user.email,
      name: account.user.name,
      memberSince: account.user.createdAt,
    },
    addresses: account.addresses,
    orders: account.orders.map((order) => ({
      id: order.id,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
      deliveryAddress: order.addressSummary,
      items: order.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    })),
  };

  const filename = `date-personale-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
