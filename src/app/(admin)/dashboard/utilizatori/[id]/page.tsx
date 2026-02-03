"use client";

import { useMemo, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { ArrowLeft, User, MapPin, ShoppingBag, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import Sidemenu from "@/components/admin/sidemenu";
import { useSidemenu } from "@/context/SidemenuContext";
import {
  roleLabels,
  statusLabels,
  roleBadgeColors,
  statusColors,
} from "@/features/users/constants";
import { formatDate } from "@/features/users/utils";
import { mockUsers } from "@/features/users/mocks";
import { mockOrders } from "@/features/orders/mocks";
import { orderStatusMap } from "@/features/orders/constants";
import { formatMoney } from "@/features/orders/utils";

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

export default function UserDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isCollapsed } = useSidemenu();

  const user = useMemo(() => {
    const currentId = Array.isArray(params?.id)
      ? params.id[0]
      : (params?.id ?? "");
    return (
      mockUsers.find(
        (candidate) => candidate.id.toLowerCase() === currentId.toLowerCase(),
      ) ?? null
    );
  }, [params?.id]);

  const userOrders = useMemo(() => {
    if (!user) return [];
    return mockOrders
      .filter((order) => order.userId?.toLowerCase() === user.id.toLowerCase())
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .map((order) => ({
        id: String(order.id),
        number: `EC-${order.id}`,
        total: formatMoney(order.total),
        date: order.createdAt,
        status: order.status,
      }));
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cinstit-secondary text-cinstit-brown">
        <div className="text-center space-y-3">
          <p className={cn("text-4xl", anton.className)}>404</p>
          <p className="text-lg font-semibold">Utilizatorul nu exista</p>
          <button
            type="button"
            onClick={() => router.push("/dashboard/utilizatori")}
            className="px-5 py-2 rounded-full border-2 border-cinstit-brown text-cinstit-brown font-semibold"
          >
            Inapoi la lista
          </button>
        </div>
      </div>
    );
  }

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
            onClick={() => router.push("/dashboard/utilizatori")}
            className="flex items-center gap-2 text-cinstit-brown/70 font-semibold hover:text-cinstit-brown transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Inapoi la utilizatori
          </button>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-cinstit-brown/60 uppercase tracking-[0.2em]">
                ID utilizator #{user.id}
              </p>
              <h1
                className={cn(
                  "text-3xl text-cinstit-brown break-all",
                  anton.className,
                )}
              >
                {user.email}
              </h1>
              <p className="text-cinstit-brown/70 font-medium">
                {user.name ?? "-"} • Creat: {formatDate(user.createdAt)} •
                Ultimul login: {formatDate(user.lastLogin)}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide border",
                    roleBadgeColors[user.role],
                  )}
                >
                  {roleLabels[user.role]}
                </span>
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide border",
                    statusColors[user.status],
                  )}
                >
                  {statusLabels[user.status]}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/dashboard/comenzi?q=${encodeURIComponent(user.id)}`,
                  )
                }
                className="px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" /> Vezi comenzi
              </button>
              <button
                type="button"
                onClick={() => alert("TODO: Gestioneaza adrese")}
                className="px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center gap-2"
              >
                <MapPin className="w-4 h-4" /> Gestioneaza adrese
              </button>
              <button
                type="button"
                onClick={() => alert("TODO: Editeaza profil")}
                className={cn(
                  "px-5 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-bold flex items-center gap-2",
                  anton.className,
                )}
              >
                <User className="w-4 h-4" /> Editeaza profil
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SummaryCard
              icon={<User className="w-5 h-5" />}
              title="Status"
              value={statusLabels[user.status]}
              subtitle={`Rol: ${roleLabels[user.role]}`}
            />
            <SummaryCard
              icon={<ShoppingBag className="w-5 h-5" />}
              title="Comenzi"
              value={`${userOrders.length}`}
              subtitle="Total comenzi inregistrate"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-4">
              <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
                <header className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      profil
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Profil general
                    </h2>
                  </div>
                  <User className="text-cinstit-brown/50" />
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoRow label="Nume complet" value={user.name ?? "-"} />
                  <InfoRow label="Email" value={user.email} />
                  <InfoRow
                    label="Creat la"
                    value={formatDate(user.createdAt)}
                  />
                  <InfoRow
                    label="Ultimul login"
                    value={formatDate(user.lastLogin)}
                  />
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
                <header className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      comenzi
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Ultimele comenzi
                    </h2>
                  </div>
                  <ShoppingBag className="text-cinstit-brown/50" />
                </header>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {userOrders.length === 0 && (
                    <p className="text-sm text-cinstit-brown/60">
                      Nu sunt comenzi inregistrate.
                    </p>
                  )}
                  {userOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between border border-cinstit-brown/10 rounded-xl px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-cinstit-brown">
                          {order.number}
                        </p>
                        <p className="text-xs text-cinstit-brown/60">
                          {formatDate(order.date)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-cinstit-brown">
                          {order.total}
                        </p>
                        <span
                          className={cn(
                            "text-[0.65rem] px-3 py-1 rounded-full",
                            orderStatusMap[
                              order.status as keyof typeof orderStatusMap
                            ].color,
                          )}
                        >
                          {
                            orderStatusMap[
                              order.status as keyof typeof orderStatusMap
                            ].label
                          }
                        </span>
                      </div>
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
                      adrese
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Adrese salvate
                    </h2>
                  </div>
                  <MapPin className="text-cinstit-brown/50" />
                </header>

                <div className="space-y-3">
                  {user.addresses.length === 0 && (
                    <p className="text-sm text-cinstit-brown/60">
                      Nicio adresa salvata.
                    </p>
                  )}
                  {user.addresses.map((address) => (
                    <div
                      key={address.id}
                      className="border border-cinstit-brown/10 rounded-xl p-4"
                    >
                      <p className="font-semibold text-cinstit-brown">
                        {address.label}
                      </p>
                      <p className="text-sm text-cinstit-brown/70">
                        {address.addressLine}
                      </p>
                      <p className="text-xs text-cinstit-brown/50">
                        {address.city}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
                <header className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      wishlist & cos
                    </p>
                    <h2 className="text-xl font-bold text-cinstit-brown">
                      Activitate curenta
                    </h2>
                  </div>
                  <Star className="text-cinstit-brown/50" />
                </header>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-cinstit-brown/10 bg-cinstit-secondary/30 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      Wishlist
                    </p>
                    {user.wishlist.length === 0 ? (
                      <p className="text-sm text-cinstit-brown/60 mt-2">
                        Wishlist gol.
                      </p>
                    ) : (
                      <div className="space-y-2 mt-2">
                        {user.wishlist.map((item) => (
                          <div
                            key={item.id}
                            className="border border-cinstit-brown/10 rounded-xl px-3 py-2 bg-white"
                          >
                            <p className="text-sm font-semibold text-cinstit-brown truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-cinstit-brown/60">
                              #{item.id}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-cinstit-brown/10 bg-cinstit-secondary/30 p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      Cos
                    </p>
                    {user.cart.length === 0 ? (
                      <p className="text-sm text-cinstit-brown/60 mt-2">
                        Cosul nu contine produse.
                      </p>
                    ) : (
                      <div className="space-y-2 mt-2">
                        {user.cart.map((item) => (
                          <div
                            key={item.id}
                            className="border border-cinstit-brown/10 rounded-xl px-3 py-2 bg-white flex items-center justify-between gap-2"
                          >
                            <p className="text-sm font-semibold text-cinstit-brown truncate flex-1">
                              {item.name}
                            </p>
                            <span className="text-xs font-semibold text-cinstit-brown/70 border border-cinstit-brown/20 rounded-full px-2 py-1">
                              {item.qty}x
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
