"use client";

import { cn } from "@/lib/utils";
import { AdminPanel } from "@/components/admin/AdminShell";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useElementSize } from "@/lib/hooks/useElementSize";
import {
  adminRaisedSurfaceClass,
  adminSurfaceClass,
} from "@/components/admin/admin-theme";
import {
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import { ArrowUp, Users, Eye, TrendingUp } from "lucide-react";

type ChartPoint = { name: string; value: number };

type PiePoint = { name: string; value: number; color: string; label: string };

type DashboardStats = {
  totalRevenueLast7Days: number;
  revenueChangePct: number;
  topProductsTotal: number;
  ordersToday: number;
  ordersTodayChangePct: number;
  pendingOrders: number;
  newAccounts24h: number;
  newAccountsChangePct: number;
  visitors24h: number;
  visitorsChangePct: number;
  conversionRate24h: number;
  conversionRateChangePct: number;
};

type DashboardGraphsProps = {
  revenueData: ChartPoint[];
  pieData: PiePoint[];
  stats: Pick<
    DashboardStats,
    "totalRevenueLast7Days" | "revenueChangePct" | "topProductsTotal"
  >;
};

type DashboardStatsCardsProps = {
  stats: Pick<
    DashboardStats,
    | "ordersToday"
    | "ordersTodayChangePct"
    | "pendingOrders"
    | "newAccounts24h"
    | "newAccountsChangePct"
    | "visitors24h"
    | "visitorsChangePct"
    | "conversionRate24h"
    | "conversionRateChangePct"
  >;
};

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number; name: string }[];
  label?: string;
}) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-[1rem] border border-cinstit-brown/10 bg-white/96 p-3">
        <p className="text-sm font-bold text-cinstit-brown">{label}</p>
        <p className="text-sm text-cinstit-brown">
          {payload[0].value.toLocaleString()} {payload[0].name === "value" ? "MDL" : ""}
        </p>
      </div>
    );
  }
  return null;
};

const formatSignedPercent = (value: number, fractionDigits = 1) => {
  const normalized = Number.isFinite(value) ? value : 0;
  const sign = normalized > 0 ? "+" : "";
  return `${sign}${normalized.toFixed(fractionDigits)}%`;
};

const formatInteger = (value: number) =>
  value.toLocaleString("ro-RO", { maximumFractionDigits: 0 });

const formatOneDecimal = (value: number) =>
  value.toLocaleString("ro-RO", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

const trendBadgeClass = (value: number) =>
  value >= 0
    ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
    : "border border-rose-200 bg-rose-50 text-rose-800";

const metricIconToneClass = (accent: "highlight" | "muted") =>
  accent === "highlight"
    ? "border-cinstit-main/30 bg-cinstit-highlight/58 text-cinstit-brown"
    : "border-cinstit-brown/12 bg-[#efe5d2] text-cinstit-brown";

function DashboardInlineLoading({
  label,
  spinnerClassName,
}: {
  label: string;
  spinnerClassName?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 text-cinstit-brown">
      <LoadingSpinner className={spinnerClassName} />
      <span className={cn("text-sm uppercase tracking-wide", "font-anton")}>
        {label}
      </span>
    </div>
  );
}

export function DashboardGraphs({
  revenueData,
  pieData,
  stats,
}: DashboardGraphsProps) {
  const pieTotal = Math.max(stats.topProductsTotal, 1);
  const hasSalesData = pieData.length > 0 && stats.topProductsTotal > 0;
  const { ref: revenueChartRef, size: revenueChartSize } =
    useElementSize<HTMLDivElement>();
  const { ref: pieChartRef, size: pieChartSize } =
    useElementSize<HTMLDivElement>();

  return (
    <>
      <AdminPanel className="col-span-12 overflow-hidden p-5 md:p-6 lg:p-7">
        <div className="mb-5 flex flex-col justify-between gap-4 md:mb-6 md:flex-row md:items-start">
          <div>
            <p className="mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-cinstit-browndeschis/78">
              Vedere generala
            </p>
            <h2 className={cn("mb-1 text-2xl text-cinstit-brown md:text-4xl", "font-anton")}>
              Venituri Totale
            </h2>
            <p className="text-sm font-medium text-cinstit-browndeschis/88 md:text-base">
              Ultimile 7 zile
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end">
            <div className={cn("text-2xl md:text-3xl text-cinstit-brown", "font-anton")}>
              {formatInteger(stats.totalRevenueLast7Days)} MDL
            </div>
            <div
              className={cn(
                "mt-1 flex items-center rounded-full px-3 py-1 text-sm font-bold md:text-base",
                trendBadgeClass(stats.revenueChangePct),
              )}
            >
              <TrendingUp className="w-4 h-4 mr-1 stroke-[3px]" />
              <span>{formatSignedPercent(stats.revenueChangePct)}</span>
              <span className="text-xs ml-1 font-normal hidden sm:inline">
                vs saptamana trecuta
              </span>
            </div>
          </div>
        </div>

        <div
          ref={revenueChartRef}
          className="h-[300px] w-full min-h-[300px] md:h-[360px] md:min-h-[360px] xl:h-[410px] xl:min-h-[410px]"
        >
          {revenueChartSize.width > 0 && revenueChartSize.height > 0 ? (
            <AreaChart
              width={revenueChartSize.width}
              height={revenueChartSize.height}
              data={revenueData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#feba17" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#feba17" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 6" vertical={false} stroke="#dcc8a6" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#6c431d", fontSize: 12, fontWeight: 700 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#6c431d", fontSize: 12, fontWeight: 500 }}
                tickFormatter={(value) => `${value / 1000}k`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#6c431d"
                fillOpacity={1}
                fill="url(#colorRevenue)"
                strokeWidth={2.5}
              />
            </AreaChart>
          ) : null}
        </div>
      </AdminPanel>

      <div
        className={cn(
          adminSurfaceClass,
          "col-span-12 flex flex-col p-5 md:p-6 lg:p-7 xl:col-span-6",
        )}
      >
        <h2 className={cn("mb-2 text-center text-xl text-cinstit-brown md:text-3xl", "font-anton")}>
          Top Produse Vandute
        </h2>
        <p className="mb-5 text-center text-sm font-medium text-cinstit-browndeschis/84 md:mb-6">
          Distributia vanzarilor pe categorii top
        </p>

        <div className="flex flex-1 flex-col items-center gap-6 md:gap-7">
          {hasSalesData ? (
            <>
              <div className="grid w-full gap-6 md:gap-7 xl:grid-cols-[15rem_minmax(0,1fr)] xl:items-center">
                <div
                  ref={pieChartRef}
                  className="relative mx-auto h-[220px] w-[220px] shrink-0 md:h-[250px] md:w-[250px]"
                >
                  <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                    <span className={cn("text-3xl md:text-4xl text-cinstit-brown", "font-anton")}>
                      {formatInteger(stats.topProductsTotal)}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-cinstit-browndeschis/76">
                      Produse
                    </span>
                  </div>
                  {pieChartSize.width > 0 && pieChartSize.height > 0 ? (
                    <PieChart width={pieChartSize.width} height={pieChartSize.height}>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={64}
                        outerRadius={98}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  ) : null}
                </div>

                <div className="w-full space-y-2.5 md:space-y-3">
                  {pieData.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-cinstit-brown/10 py-3 first:pt-0 last:border-0 last:pb-0 sm:items-center sm:gap-4"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="block truncate text-sm font-bold leading-6 text-cinstit-brown">
                            {item.label}
                          </span>
                          <span className="truncate text-xs text-cinstit-browndeschis/82">
                            {item.name}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="block font-bold text-cinstit-brown">
                          {formatInteger(item.value)} buc
                        </span>
                        <span className="text-xs text-cinstit-browndeschis/82">
                          {Math.round((item.value / pieTotal) * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-[320px] w-full flex-1 items-center justify-center">
              <p className={cn("text-2xl md:text-3xl text-cinstit-brown text-center", "font-anton")}>
                Nu sunt vanzari la moment
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function DashboardCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        adminRaisedSurfaceClass,
        "row-span-2 flex min-h-[11.5rem] flex-col items-center justify-center p-4 md:min-h-[14rem] md:p-6",
        "col-span-6",
        className,
      )}
    >
      <DashboardInlineLoading label="Se incarca" />
    </div>
  );
}

export function DashboardStatsCards({ stats }: DashboardStatsCardsProps) {
  return (
    <div className="col-span-12 grid grid-cols-12 gap-4 xl:col-span-6">
      <div
        className={cn(
          adminRaisedSurfaceClass,
          "col-span-12 flex min-h-[11.5rem] flex-col bg-white p-4 md:col-span-6 md:min-h-[14rem] md:p-6",
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3 md:mb-5">
          <div className="flex items-center gap-3">
            <div className={cn("rounded-[1rem] border p-2.5", metricIconToneClass("highlight"))}>
              <ArrowUp className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-cinstit-browndeschis/90 md:text-lg">
              Comenzi Astazi
            </h3>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-sm font-bold",
              trendBadgeClass(stats.ordersTodayChangePct),
            )}
          >
            {formatSignedPercent(stats.ordersTodayChangePct, 0)}
          </span>
        </div>

        <div className="mt-1 space-y-1.5 md:mt-auto md:space-y-2">
          <p className={cn("text-[2.75rem] leading-none md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatInteger(stats.ordersToday)}
          </p>
          <p className="text-sm font-medium text-cinstit-browndeschis/84">
            {formatInteger(stats.pendingOrders)} in asteptare
          </p>
          <p className="text-xs text-cinstit-browndeschis/70">
            Activitate operationala din ultimele ore
          </p>
        </div>
      </div>

      <div
        className={cn(
          adminRaisedSurfaceClass,
          "col-span-12 flex min-h-[11.5rem] flex-col bg-white p-4 md:col-span-6 md:min-h-[14rem] md:p-6",
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3 md:mb-5">
          <div className="flex items-center gap-3">
            <div className={cn("rounded-[1rem] border p-2.5", metricIconToneClass("muted"))}>
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-cinstit-browndeschis/90 md:text-lg">
              Conturi Noi
            </h3>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-sm font-bold",
              trendBadgeClass(stats.newAccountsChangePct),
            )}
          >
            {formatSignedPercent(stats.newAccountsChangePct, 0)}
          </span>
        </div>

        <div className="mt-1 space-y-1.5 md:mt-auto md:space-y-2">
          <p className={cn("text-[2.75rem] leading-none md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatInteger(stats.newAccounts24h)}
          </p>
          <p className="text-sm font-medium text-cinstit-browndeschis/84">Ultimele 24h</p>
          <p className="text-xs text-cinstit-browndeschis/70">
            Utilizatori noi intrati in ecosistem
          </p>
        </div>
      </div>

      <div
        className={cn(
          adminRaisedSurfaceClass,
          "col-span-12 flex min-h-[11.5rem] flex-col bg-white p-4 md:col-span-6 md:min-h-[14rem] md:p-6",
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3 md:mb-5">
          <div className="flex items-center gap-3">
            <div className={cn("rounded-[1rem] border p-2.5", metricIconToneClass("highlight"))}>
              <Eye className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-cinstit-browndeschis/90 md:text-lg">
              Vizitatori
            </h3>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-sm font-bold",
              trendBadgeClass(stats.visitorsChangePct),
            )}
          >
            {formatSignedPercent(stats.visitorsChangePct, 0)}
          </span>
        </div>

        <div className="mt-1 space-y-1.5 md:mt-auto md:space-y-2">
          <p className={cn("text-[2.75rem] leading-none md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatInteger(stats.visitors24h)}
          </p>
          <p className="text-sm font-medium text-cinstit-browndeschis/84">Ultimele 24h</p>
          <p className="text-xs text-cinstit-browndeschis/70">
            Trafic util urmarit pentru performanta
          </p>
        </div>
      </div>

      <div
        className={cn(
          adminRaisedSurfaceClass,
          "col-span-12 flex min-h-[11.5rem] flex-col bg-white p-4 md:col-span-6 md:min-h-[14rem] md:p-6",
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3 md:mb-5">
          <div className="flex items-center gap-3">
            <div className={cn("rounded-[1rem] border p-2.5", metricIconToneClass("muted"))}>
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-cinstit-browndeschis/90 md:text-lg">
              Conversii
            </h3>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-sm font-bold",
              trendBadgeClass(stats.conversionRateChangePct),
            )}
          >
            {formatSignedPercent(stats.conversionRateChangePct, 0)}
          </span>
        </div>

        <div className="mt-1 space-y-1.5 md:mt-auto md:space-y-2">
          <p className={cn("text-[2.75rem] leading-none md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatOneDecimal(stats.conversionRate24h)}%
          </p>
          <p className="text-sm font-medium text-cinstit-browndeschis/84">Ultimele 24h</p>
          <p className="text-xs text-cinstit-browndeschis/70">
            Raport dintre trafic si actiuni finalizate
          </p>
        </div>
      </div>
    </div>
  );
}

export function DashboardGraphsSkeleton() {
  return (
    <>
      <AdminPanel className="col-span-12 overflow-hidden p-4 md:p-6 lg:p-7">
        <div className="flex h-full min-h-[300px] items-center justify-center md:min-h-[360px] xl:min-h-[410px]">
          <DashboardInlineLoading
            label="Se incarca"
            spinnerClassName="h-9 w-9 border-4"
          />
        </div>
      </AdminPanel>

      <div
        className={cn(
          adminSurfaceClass,
          "col-span-12 flex flex-col p-4 md:p-6 lg:p-7 xl:col-span-6",
        )}
      >
        <div className="h-full min-h-[320px] flex items-center justify-center">
          <DashboardInlineLoading
            label="Se incarca datele"
            spinnerClassName="h-9 w-9 border-4"
          />
        </div>
      </div>
    </>
  );
}

export function DashboardStatsCardsSkeleton() {
  return (
    <div className="col-span-12 grid grid-cols-12 gap-4 xl:col-span-6">
      <DashboardCardSkeleton className="col-span-12 md:col-span-6" />
      <DashboardCardSkeleton className="col-span-12 md:col-span-6" />
      <DashboardCardSkeleton className="col-span-12 md:col-span-6" />
      <DashboardCardSkeleton className="col-span-12 md:col-span-6" />
    </div>
  );
}
