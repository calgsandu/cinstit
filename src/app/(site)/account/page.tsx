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
  title: "Contul meu | Cinstit",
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
    <main className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[4%] top-[14rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[8%] top-[18rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute left-[10%] bottom-[18rem] h-16 w-16 rounded-[1.25rem] opacity-40" />
      <div className="pointer-events-none absolute right-[9%] bottom-[14rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <section className="relative overflow-hidden bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-5 sm:py-6 md:py-7">
          <p className="section-kicker text-cinstit-browndeschis/78">Contul meu</p>
          <h1 className="mt-2 font-anton text-[clamp(2.2rem,4.8vw,4.4rem)] leading-[0.96] tracking-[0.01em] text-cinstit-brown">
            Administrare cont
          </h1>
          <p className="mt-2 max-w-[54ch] text-sm leading-6 text-cinstit-browndeschis/84 sm:text-base">
            Vezi comenzile trecute si actualizeaza rapid adresele, numele si datele contului.
          </p>
        </div>
      </section>

      <section className="site-container py-6 sm:py-8 md:py-10">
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
