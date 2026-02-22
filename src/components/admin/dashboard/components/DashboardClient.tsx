"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AdminPanel } from "@/components/admin/AdminShell";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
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
      <div className="bg-cinstit-secondary border border-cinstit-brown p-2 rounded-lg shadow-lg">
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
  value >= 0 ? "text-green-600 bg-green-100" : "text-red-700 bg-red-100";

export function DashboardGraphs({
  revenueData,
  pieData,
  stats,
}: DashboardGraphsProps) {
  const pieTotal = Math.max(stats.topProductsTotal, 1);
  const hasSalesData = pieData.length > 0 && stats.topProductsTotal > 0;
  const revenueChartRef = useRef<HTMLDivElement | null>(null);
  const pieChartRef = useRef<HTMLDivElement | null>(null);
  const [revenueChartSize, setRevenueChartSize] = useState({ width: 0, height: 0 });
  const [pieChartSize, setPieChartSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const revenueElement = revenueChartRef.current;
    if (!revenueElement) return;

    const updateRevenueSize = () => {
      const rect = revenueElement.getBoundingClientRect();
      setRevenueChartSize({
        width: Math.max(Math.floor(rect.width), 0),
        height: Math.max(Math.floor(rect.height), 0),
      });
    };

    updateRevenueSize();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      updateRevenueSize();
    });

    observer.observe(revenueElement);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const pieElement = pieChartRef.current;
    if (!pieElement) return;

    const updatePieSize = () => {
      const rect = pieElement.getBoundingClientRect();
      setPieChartSize({
        width: Math.max(Math.floor(rect.width), 0),
        height: Math.max(Math.floor(rect.height), 0),
      });
    };

    updatePieSize();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      updatePieSize();
    });

    observer.observe(pieElement);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <AdminPanel className="p-4 overflow-hidden row-span-2 max-h-[500px]">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h2 className={cn("text-2xl md:text-4xl uppercase text-cinstit-brown mb-1", "font-anton")}>
              Venituri Totale
            </h2>
            <p className="text-cinstit-brown/70 font-medium text-sm md:text-base">
              Ultimile 7 zile
            </p>
          </div>

          <div className="flex items-start md:items-end flex-col">
            <div className={cn("text-2xl md:text-3xl text-cinstit-brown", "font-anton")}>
              {formatInteger(stats.totalRevenueLast7Days)} MDL
            </div>
            <div
              className={cn(
                "flex items-center font-bold text-sm md:text-lg px-3 py-1 rounded-full mt-1",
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

        <div ref={revenueChartRef} className="h-[250px] md:flex-1 w-full min-h-[250px]">
          {revenueChartSize.width > 0 && revenueChartSize.height > 0 ? (
            <AreaChart
              width={revenueChartSize.width}
              height={revenueChartSize.height}
              data={revenueData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#feba17" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#feba17" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#4e1f00", fontSize: 12, fontWeight: 600 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#4e1f00", fontSize: 12 }}
                tickFormatter={(value) => `${value / 1000}k`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#4e1f00"
                fillOpacity={1}
                fill="url(#colorRevenue)"
                strokeWidth={2}
              />
            </AreaChart>
          ) : null}
        </div>
      </AdminPanel>

      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm row-span-2",
          "col-span-12",
          "md:row-start-6 md:row-end-12 md:col-start-1 md:col-end-7",
        )}
      >
        <h2 className={cn("text-xl md:text-3xl uppercase text-cinstit-brown text-center mb-2", "font-anton")}>
          Top Produse Vandute
        </h2>
        <p className="text-center text-cinstit-brown/60 text-sm mb-6 font-medium">
          Distributia vanzarilor pe categorii top
        </p>

        <div className="flex flex-col items-center gap-8 flex-1">
          {hasSalesData ? (
            <>
              <div
                ref={pieChartRef}
                className="w-[180px] h-[180px] md:w-[220px] md:h-[220px] shrink-0 relative"
              >
                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                  <span className={cn("text-2xl md:text-3xl text-cinstit-brown", "font-anton")}>
                    {formatInteger(stats.topProductsTotal)}
                  </span>
                  <span className="text-xs font-bold text-cinstit-brown/60 uppercase">
                    Produse
                  </span>
                </div>
                {pieChartSize.width > 0 && pieChartSize.height > 0 ? (
                  <PieChart width={pieChartSize.width} height={pieChartSize.height}>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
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

              <div className="w-full space-y-4">
                {pieData.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between border-b border-cinstit-brown/10 pb-2 last:border-0"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="flex flex-col">
                        <span className="font-bold text-cinstit-brown text-sm">{item.label}</span>
                        <span className="text-xs text-cinstit-brown/60">{item.name}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block font-bold text-cinstit-brown">
                        {formatInteger(item.value)} buc
                      </span>
                      <span className="text-xs text-cinstit-brown/60">
                        {Math.round((item.value / pieTotal) * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 min-h-[320px] w-full flex items-center justify-center">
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
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-6 flex flex-col justify-center items-center shadow-sm row-span-2",
        "col-span-6",
        className,
      )}
    >
      <div className="flex flex-col items-center gap-3 text-cinstit-brown">
        <LoadingSpinner />
        <span className={cn("text-xs uppercase tracking-wide", "font-anton")}>
          Se incarca
        </span>
      </div>
    </div>
  );
}

export function DashboardStatsCards({ stats }: DashboardStatsCardsProps) {
  return (
    <>
      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-6 flex flex-col justify-between shadow-sm row-span-2",
          "col-span-6",
          "md:row-start-6 md:row-end-9 md:col-start-7 md:col-end-10",
        )}
      >
        <div className="flex justify-between items-start">
          <div className="p-2 bg-cinstit-highlight rounded-xl text-cinstit-brown">
            <ArrowUp className="w-6 h-6" />
          </div>
          <span
            className={cn(
              "text-sm font-bold px-2 py-1 rounded-lg",
              trendBadgeClass(stats.ordersTodayChangePct),
            )}
          >
            {formatSignedPercent(stats.ordersTodayChangePct, 0)}
          </span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Comenzi Astazi
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatInteger(stats.ordersToday)}
          </p>
          <p className="text-xs text-cinstit-brown/60 mt-1">
            {formatInteger(stats.pendingOrders)} in asteptare
          </p>
        </div>
      </div>

      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-6 flex flex-col justify-between shadow-sm row-span-2",
          "col-span-6",
          "md:row-start-6 md:row-end-9 md:col-start-10 md:col-end-13",
        )}
      >
        <div className="flex justify-between items-start">
          <div className="p-2 bg-cinstit-brown/10 rounded-xl text-cinstit-brown">
            <Users className="w-6 h-6" />
          </div>
          <span
            className={cn(
              "text-sm font-bold px-2 py-1 rounded-lg",
              trendBadgeClass(stats.newAccountsChangePct),
            )}
          >
            {formatSignedPercent(stats.newAccountsChangePct, 0)}
          </span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Conturi Noi
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatInteger(stats.newAccounts24h)}
          </p>
          <p className="text-xs text-cinstit-brown/60 mt-1">Ultimele 24h</p>
        </div>
      </div>

      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-6 flex flex-col justify-between shadow-sm row-span-2",
          "col-span-6",
          "md:row-start-9 md:row-end-12 md:col-start-7 md:col-end-10",
        )}
      >
        <div className="flex justify-between items-start">
          <div className="p-2 bg-cinstit-highlight rounded-xl text-cinstit-brown">
            <Eye className="w-6 h-6" />
          </div>
          <span
            className={cn(
              "text-sm font-bold px-2 py-1 rounded-lg",
              trendBadgeClass(stats.visitorsChangePct),
            )}
          >
            {formatSignedPercent(stats.visitorsChangePct, 0)}
          </span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Vizitatori
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatInteger(stats.visitors24h)}
          </p>
          <p className="text-xs text-cinstit-brown/60 mt-1">Ultimele 24h</p>
        </div>
      </div>

      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-6 flex flex-col justify-between shadow-sm row-span-2",
          "col-span-6",
          "md:row-start-9 md:row-end-12 md:col-start-10 md:col-end-13",
        )}
      >
        <div className="flex justify-between items-start">
          <div className="p-2 bg-cinstit-brown/10 rounded-xl text-cinstit-brown">
            <TrendingUp className="w-6 h-6" />
          </div>
          <span
            className={cn(
              "text-sm font-bold px-2 py-1 rounded-lg",
              trendBadgeClass(stats.conversionRateChangePct),
            )}
          >
            {formatSignedPercent(stats.conversionRateChangePct, 0)}
          </span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Conversii
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>
            {formatOneDecimal(stats.conversionRate24h)}%
          </p>
          <p className="text-xs text-cinstit-brown/60 mt-1">Ultimele 24h</p>
        </div>
      </div>
    </>
  );
}

export function DashboardGraphsSkeleton() {
  return (
    <>
      <AdminPanel className="p-4 overflow-hidden row-span-2 max-h-[500px]">
        <div className="h-full min-h-[250px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-cinstit-brown">
            <LoadingSpinner className="h-9 w-9 border-4" />
            <span className={cn("text-sm uppercase tracking-wide", "font-anton")}>
              Se incarca
            </span>
          </div>
        </div>
      </AdminPanel>

      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm row-span-2",
          "col-span-12",
          "md:row-start-6 md:row-end-12 md:col-start-1 md:col-end-7",
        )}
      >
        <div className="h-full min-h-[320px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-cinstit-brown">
            <LoadingSpinner className="h-9 w-9 border-4" />
            <span className={cn("text-sm uppercase tracking-wide", "font-anton")}>
              Se incarca datele
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

export function DashboardStatsCardsSkeleton() {
  return (
    <>
      <DashboardCardSkeleton className="md:row-start-6 md:row-end-9 md:col-start-7 md:col-end-10" />
      <DashboardCardSkeleton className="md:row-start-6 md:row-end-9 md:col-start-10 md:col-end-13" />
      <DashboardCardSkeleton className="md:row-start-9 md:row-end-12 md:col-start-7 md:col-end-10" />
      <DashboardCardSkeleton className="md:row-start-9 md:row-end-12 md:col-start-10 md:col-end-13" />
    </>
  );
}
