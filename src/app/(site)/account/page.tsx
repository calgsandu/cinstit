import { redirect } from "next/navigation";
import { AccountDashboardClient, getAccountData } from "@/features/account";
import { ActivePaymentBanner } from "@/features/commerce";
import { getCheckoutActivePayment } from "@/features/commerce/server/checkout";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { buildAuthDialogHomePath } from "@/features/storefront/lib/auth-dialog";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contul meu | Cinstit",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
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

      <section className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-8 sm:py-10 md:py-12">
          <p className="section-kicker text-cinstit-browndeschis/78">Contul meu</p>
          <h1 className="font-anton text-[clamp(2.6rem,5.5vw,5.3rem)] leading-[0.95] tracking-[0.01em] text-cinstit-brown">
            Administrare cont
          </h1>
          <p className="mt-3 max-w-[58ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
            Gestioneaza datele personale, adresele de livrare si istoricul comenzilor.
          </p>
        </div>
      </section>

      <section className="site-container py-10 md:py-14">
        {activePayment?.payUrl ? (
          <div className="mb-6">
            <ActivePaymentBanner
              activePayment={activePayment}
              title="Ai o sesiune de plată activă asociată contului tău."
              description="Poți relua imediat plata ultimei comenzi fără să reiei checkout-ul de la zero."
            />
          </div>
        ) : null}
        <AccountDashboardClient account={account} isAdmin={Boolean(adminUser)} />
      </section>
    </main>
  );
}
