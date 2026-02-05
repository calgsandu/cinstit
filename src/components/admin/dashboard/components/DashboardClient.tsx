"use client";

import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import {
  LineChart,
  Line,
  ResponsiveContainer,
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

type DashboardClientProps = {
  revenueData: ChartPoint[];
  trafficData: ChartPoint[];
  pieData: PiePoint[];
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

export function DashboardClient({ revenueData, trafficData, pieData }: DashboardClientProps) {
  return (
    <AdminGrid>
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
              35.000 MDL
            </div>
            <div className="flex items-center text-green-700 font-bold text-sm md:text-lg bg-green-100 px-3 py-1 rounded-full mt-1">
              <TrendingUp className="w-4 h-4 mr-1 stroke-[3px]" />
              <span>+15.4%</span>
              <span className="text-xs text-green-800 ml-1 font-normal hidden sm:inline">
                vs saptamana trecuta
              </span>
            </div>
          </div>
        </div>

        <div className="h-[250px] md:flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
          </ResponsiveContainer>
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
          <div className="w-[180px] h-[180px] md:w-[220px] md:h-[220px] shrink-0 relative">
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
              <span className={cn("text-2xl md:text-3xl text-cinstit-brown", "font-anton")}>88</span>
              <span className="text-xs font-bold text-cinstit-brown/60 uppercase">Produse</span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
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
            </ResponsiveContainer>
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
                  <span className="block font-bold text-cinstit-brown">{item.value} buc</span>
                  <span className="text-xs text-cinstit-brown/60">
                    {Math.round((item.value / 88) * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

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
          <span className="text-green-600 text-sm font-bold bg-green-100 px-2 py-1 rounded-lg">+12%</span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Comenzi Astazi
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>54</p>
          <p className="text-xs text-cinstit-brown/60 mt-1">4 in asteptare</p>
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
          <span className="text-green-600 text-sm font-bold bg-green-100 px-2 py-1 rounded-lg">+2</span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Conturi Noi
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>24</p>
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
          <span className="text-green-600 text-sm font-bold bg-green-100 px-2 py-1 rounded-lg">+9%</span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Vizitatori
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>1.242</p>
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
          <span className="text-green-600 text-sm font-bold bg-green-100 px-2 py-1 rounded-lg">+4%</span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", "font-anton")}>
            Conversii
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", "font-anton")}>3.8%</p>
          <p className="text-xs text-cinstit-brown/60 mt-1">Ultimele 24h</p>
        </div>
      </div>
    </AdminGrid>
  );
}
