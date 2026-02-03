"use client";

import { useMemo, type ReactNode } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import {
  ArrowLeft,
  Truck,
  Receipt,
  MapPin,
  CreditCard,
  Package,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Sidemenu from "@/components/admin/sidemenu";
import { useSidemenu } from "@/context/SidemenuContext";
import {
  orderStatusMap,
  paymentStatusMap,
  deliveryStatusMap,
} from "@/features/orders/constants";
import { formatDateTime, formatMoney } from "@/features/orders/utils";
import { mockOrders } from "@/features/orders/mocks";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

const InfoRow = ({
  label,
  value,
  align = "left",
}: {
  label: string;
  value: string | number;
  align?: "left" | "right";
}) => (
  <div className={cn("w-full min-w-0", align === "right" && "text-right")}>
    <p className="text-[0.6rem] uppercase tracking-[0.3em] text-cinstit-brown/50">
      {label}
    </p>
    <p className="text-sm font-semibold text-cinstit-brown word-break-words">
      {value}
    </p>
  </div>
);

const SummaryCard = ({
  icon,
  title,
  value,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  subtitle: string;
}) => (
  <div className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
          {title}
        </p>
        <p
          className={cn(
            "text-3xl font-bold text-cinstit-brown",
            anton.className,
          )}
        >
          {value}
        </p>
        <p className="text-sm text-cinstit-brown/70">{subtitle}</p>
      </div>
      <div className="text-cinstit-brown/50">{icon}</div>
    </div>
  </div>
);

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isCollapsed } = useSidemenu();

  const order = useMemo(() => {
    const currentId = Array.isArray(params?.id)
      ? params.id[0]
      : (params?.id ?? "");
    const numericId = Number(currentId);
    if (Number.isNaN(numericId)) return null;
    return mockOrders.find((candidate) => candidate.id === numericId) ?? null;
  }, [params?.id]);

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cinstit-secondary text-cinstit-brown">
        <div className="text-center space-y-3">
          <p className={cn("text-4xl", anton.className)}>404</p>
          <p className="text-lg font-semibold">Comanda nu exista</p>
          <button
            type="button"
            onClick={() => router.push("/dashboard/comenzi")}
            className="px-5 py-2 rounded-full border-2 border-cinstit-brown text-cinstit-brown font-semibold"
          >
            Inapoi la lista
          </button>
        </div>
      </div>
    );
  }

  const statusMeta = orderStatusMap[order.status];
  const contact = order.esteGuest
    ? (order.emailVizitator ?? "-")
    : (order.userId ?? "-");
  const itemsCount = order.items.reduce((sum, item) => sum + item.cantitate, 0);
  const latestPayment = order.plati[0] ?? null;

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11",
      )}
    >
      <div
        className={cn(
          "transition-all duration-300 row-span-2",
          isCollapsed ? "col-span-2" : "col-span-12",
          "md:row-start-1 md:row-end-6 md:col-start-1",
          isCollapsed ? "md:col-end-2" : "md:col-end-4",
        )}
      >
        <Sidemenu />
      </div>

      <section
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm relative overflow-hidden",
          isCollapsed ? "col-span-10" : "col-span-12",
          "md:row-start-1 md:row-end-6",
          isCollapsed
            ? "md:col-start-2 md:col-end-13"
            : "md:col-start-4 md:col-end-13",
        )}
      >
        <div className="flex flex-col gap-4 mb-8">
          <button
            type="button"
            onClick={() => router.push("/dashboard/comenzi")}
            className="flex items-center gap-2 text-cinstit-brown/70 font-semibold hover:text-cinstit-brown transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Inapoi la comenzi
          </button>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-cinstit-brown/60 uppercase tracking-[0.2em]">
                ID comanda #{order.id}
              </p>
              <h1
                className={cn(
                  "text-3xl text-cinstit-brown word-break-words",
                  anton.className,
                )}
              >
                {formatMoney(order.total)}
              </h1>
              <p className="text-cinstit-brown/70 font-medium">
                {formatDateTime(order.createdAt)} •{" "}
                {order.esteGuest ? "Guest" : "User"}: {contact} •{" "}
                {order.telefon ?? "-"}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
                    statusMeta.color,
                  )}
                >
                  {statusMeta.label}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-cinstit-main text-cinstit-brown">
                  {itemsCount} buc
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => alert("TODO: Schimba status comanda")}
                className="px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center gap-2"
              >
                <Receipt className="w-4 h-4" /> Schimba status
              </button>
              <button
                type="button"
                onClick={() => alert("TODO: Genereaza awb / tracking")}
                className={cn(
                  "px-5 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-bold flex items-center gap-2",
                  anton.className,
                )}
              >
                <Truck className="w-4 h-4" /> Livrare
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SummaryCard
              icon={<Receipt className="w-5 h-5" />}
              title="Total"
              value={formatMoney(order.total)}
              subtitle={`Subtotal: ${formatMoney(order.subtotal)} • Discount: ${formatMoney(order.discount)}`}
            />
            <SummaryCard
              icon={<CreditCard className="w-5 h-5" />}
              title="Plata"
              value={
                latestPayment?.status
                  ? paymentStatusMap[latestPayment.status].label
                  : "-"
              }
              subtitle={
                latestPayment
                  ? `Metoda: ${latestPayment.metoda ?? "-"} • ${formatDateTime(latestPayment.createdAt)}`
                  : "Nicio plata inregistrata"
              }
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-4">
              <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
                <header className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      client
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Client & contact
                    </h2>
                  </div>
                  <User className="text-cinstit-brown/50" />
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoRow
                    label="Tip"
                    value={order.esteGuest ? "Guest" : "User"}
                  />
                  <InfoRow label="Identificator" value={contact} />
                  <InfoRow label="Telefon" value={order.telefon ?? "-"} />
                  <InfoRow
                    label="Email guest"
                    value={
                      order.esteGuest ? (order.emailVizitator ?? "-") : "-"
                    }
                  />
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
                <header className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      plata
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Plati
                    </h2>
                  </div>
                  <CreditCard className="text-cinstit-brown/50" />
                </header>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {order.plati.length === 0 && (
                    <p className="text-sm text-cinstit-brown/60">
                      Nu sunt plati inregistrate.
                    </p>
                  )}
                  {order.plati.map((p) => (
                    <div
                      key={p.id}
                      className="border border-cinstit-brown/10 rounded-xl px-4 py-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-cinstit-brown">
                            Plata #{p.id}
                          </p>
                          <p className="text-xs text-cinstit-brown/60">
                            {formatDateTime(p.createdAt)} • {p.metoda ?? "-"}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-semibold text-cinstit-brown">
                            {formatMoney(p.valoare)}
                          </p>
                          {p.status && (
                            <span
                              className={cn(
                                "text-[0.65rem] px-3 py-1 rounded-full",
                                paymentStatusMap[p.status].color,
                              )}
                            >
                              {paymentStatusMap[p.status].label}
                            </span>
                          )}
                        </div>
                      </div>
                      {p.raspunsRaw && (
                        <p className="text-xs text-cinstit-brown/60 mt-2 word-break-words">
                          Raw: {p.raspunsRaw}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="grid gap-4">
              <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
                <header className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      adresa
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Livrare
                    </h2>
                  </div>
                  <MapPin className="text-cinstit-brown/50" />
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoRow label="Oras" value={order.adresa?.oras ?? "-"} />
                  <InfoRow
                    label="Regiune"
                    value={order.adresa?.regiune ?? "-"}
                  />
                  <InfoRow label="Strada" value={order.adresa?.strada ?? "-"} />
                  <InfoRow
                    label="Cod postal"
                    value={order.adresa?.codPostal ?? "-"}
                  />
                  <InfoRow label="Tara" value={order.adresa?.tara ?? "-"} />
                  <InfoRow
                    label="Telefon livrare"
                    value={order.livrare?.telefon ?? "-"}
                  />
                </div>

                <div className="mt-4 rounded-2xl border border-cinstit-brown/10 bg-cinstit-secondary/30 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                        status livrare
                      </p>
                      <p className="text-sm font-semibold text-cinstit-brown">
                        {order.livrare?.status
                          ? deliveryStatusMap[order.livrare.status].label
                          : "-"}
                      </p>
                      <p className="text-xs text-cinstit-brown/60">
                        Curier: {order.livrare?.curier ?? "-"} • Metoda:{" "}
                        {order.livrare?.metoda ?? "-"}
                      </p>
                    </div>
                    {order.livrare?.status && (
                      <span
                        className={cn(
                          "text-[0.65rem] px-3 py-1 rounded-full",
                          deliveryStatusMap[order.livrare.status].color,
                        )}
                      >
                        {deliveryStatusMap[order.livrare.status].label}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    <InfoRow
                      label="Tracking"
                      value={order.livrare?.trackingCode ?? "-"}
                    />
                    <InfoRow
                      label="Cost livrare"
                      value={formatMoney(order.livrare?.cost ?? null)}
                      align="right"
                    />
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
                <header className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      produse
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Iteme comanda
                    </h2>
                  </div>
                  <Package className="text-cinstit-brown/50" />
                </header>

                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="border border-cinstit-brown/10 rounded-xl p-4 bg-white"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl bg-cinstit-secondary/40 border border-cinstit-brown/10 flex items-center justify-center overflow-hidden shrink-0">
                          {item.varianta?.imagine ? (
                            <Image
                              src={item.varianta.imagine}
                              alt={item.numeProdusSnapshot}
                              width={64}
                              height={64}
                              className="object-cover"
                            />
                          ) : (
                            <Package className="w-6 h-6 text-cinstit-brown/40" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-cinstit-brown word-break-words">
                            {item.numeProdusSnapshot}
                          </p>
                          <p className="text-xs text-cinstit-brown/60 word-break-words">
                            SKU snapshot: {item.skuProdusSnapshot} • Varianta ID{" "}
                            {item.variantaProdusId}
                          </p>
                          {(item.produs || item.varianta) && (
                            <p className="text-xs text-cinstit-brown/60 word-break-words mt-1">
                              Produs: {item.produs?.nume ?? "-"} (
                              {item.produs?.slug ?? "-"}) • Varianta:{" "}
                              {item.varianta?.slug ?? "-"}
                            </p>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-cinstit-brown">
                            {item.cantitate}x
                          </p>
                          <p className="text-xs text-cinstit-brown/60">
                            {formatMoney(item.pretUnitar)}
                          </p>
                          <p
                            className={cn(
                              "text-sm font-bold text-cinstit-brown mt-1",
                              anton.className,
                            )}
                          >
                            {formatMoney(
                              String(Number(item.pretUnitar) * item.cantitate),
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
