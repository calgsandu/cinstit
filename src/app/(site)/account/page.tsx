import { redirect } from "next/navigation";
import { AccountDashboardClient, getAccountData } from "@/features/account";
import { parseAccountSection } from "@/features/account/lib/account-sections";
import { ActivePaymentBanner } from "@/features/commerce";
import { getCheckoutActivePayment } from "@/features/commerce/server";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { buildAuthDialogHomePath } from "@/features/storefront/lib/auth-dialog";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contul meu",
  robots: { index: false, follow: false },
};

type AccountPageProps = {
  searchParams?: Promise<{ tab?: string }>;
};

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const initialSection = parseAccountSection(resolvedSearchParams.tab);
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    redirect(
      buildAuthDialogHomePath({
        mode: "sign-in",
        redirectTo: "/account",
      }),
    );
  }

  const [account, adminUser, activePayment] = await Promise.all([
    getAccountData(userId),
    getAuthenticatedAdminUser(),
    getCheckoutActivePayment(userId),
  ]);
  if (!account) {
    redirect(
      buildAuthDialogHomePath({
        mode: "sign-in",
        redirectTo: "/account",
      }),
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-clip bg-cinstit-secondary">
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-5 sm:py-6 md:py-7">
          <h1 className="display-title mt-2">Contul meu</h1>
        </div>
      </section>

      <section className="site-container pb-10 pt-2 sm:pt-4 md:pb-14">
        {activePayment?.payUrl ? (
          <div className="mb-6">
            <ActivePaymentBanner
              activePayment={activePayment}
              title="Ai o sesiune de plată activă asociată contului tău."
              description="Poți relua imediat plata ultimei comenzi fără să reiei checkout-ul de la zero."
            />
          </div>
        ) : null}
        <AccountDashboardClient
          account={account}
          isAdmin={Boolean(adminUser)}
          initialSection={initialSection}
        />
      </section>
    </main>
  );
}
