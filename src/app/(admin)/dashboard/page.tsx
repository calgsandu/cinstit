"use client";

import { Anton } from "next/font/google";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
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
  Area
} from "recharts";
import { ArrowUp, Users, Eye, TrendingUp } from "lucide-react";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

// Mock Data
const revenueData = [
  { name: "Lun", value: 4000 },
  { name: "Mar", value: 3000 },
  { name: "Mie", value: 5000 },
  { name: "Joi", value: 2000 },
  { name: "Vin", value: 6000 },
  { name: "Sam", value: 7000 },
  { name: "Dum", value: 8000 },
];

const trafficData = [
  { name: "10:00", value: 200 },
  { name: "12:00", value: 450 },
  { name: "14:00", value: 300 },
  { name: "16:00", value: 600 },
  { name: "18:00", value: 400 },
  { name: "20:00", value: 550 },
];

const pieData = [
  { name: "Cosmic", value: 27, color: "#e88c30", label: "iPhone 17 Pro Max" }, 
  { name: "Apple AirPods", value: 16, color: "#d23f3a", label: "AirPods Pro 2" }, 
  { name: "Laptop ASUS", value: 45, color: "#feba17", label: "ASUS Zenbook S 16" }, 
];

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string }) => {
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

export default function DashboardPage() {
  const { isCollapsed } = useSidemenu();

  return (
    <div className={cn(
      "min-h-screen grid gap-4 transition-all duration-300",
      // Mobile: 12 coloane, auto-flow rows (no hardcoded row count needed for auto-flow, but keep for grid-template consistency if desired, or just auto)
      "grid-cols-12 auto-rows-auto",
      // Desktop: 11 rânduri fixed layout
      "md:grid-rows-11"
    )}>
      
      {/* DIV1 - SIDEMENU */}
      <div className={cn(
        "transition-all duration-300 row-span-2",
        // Mobile: col-span-2 (collapsed) or full (expanded)
        isCollapsed ? "col-span-2" : "col-span-12",
        // Desktop collapsed: rows 1-5, col 1 (1/1/6/2)
        "md:row-start-1 md:row-end-6 md:col-start-1",
        isCollapsed 
          ? "md:col-end-2"  // collapsed: 1 coloană
          : "md:col-end-4"  // expanded: 3 coloane (1/1/6/4)
      )}>
        <Sidemenu />
      </div>
      
      {/* DIV2 - VENITURI TOTALE */}
      <div className={cn(
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4  flex flex-col shadow-sm relative overflow-hidden row-span-2 max-h-[500px]",
        // Mobile: fills remaining space (10 cols) or full width
        isCollapsed ? "col-span-10" : "col-span-12",
        // Desktop collapsed: rows 1-5, cols 2-12 (1/2/6/13)
        "md:row-start-1 md:row-end-6",
        isCollapsed 
          ? "md:col-start-2 md:col-end-13"
          : "md:col-start-4 md:col-end-13"
      )}>
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h2 className={cn("text-2xl md:text-4xl uppercase text-cinstit-brown mb-1", anton.className)}>
              Venituri Totale
            </h2>
            <p className="text-cinstit-brown/70 font-medium text-sm md:text-base">Ultimile 7 zile</p>
          </div>
          
          <div className="flex items-start md:items-end flex-col">
            <div className={cn("text-2xl md:text-3xl text-cinstit-brown", anton.className)}>
              35.000 MDL
            </div>
            <div className="flex items-center text-green-700 font-bold text-sm md:text-lg bg-green-100 px-3 py-1 rounded-full mt-1">
              <TrendingUp className="w-4 h-4 mr-1 stroke-[3px]" />
              <span>+15.4%</span>
              <span className="text-xs text-green-800 ml-1 font-normal hidden sm:inline">vs saptamana trecuta</span>
            </div>
          </div>
        </div>
        
        <div className="h-[250px] md:flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#feba17" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#feba17" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#4e1f00', fontSize: 12, fontWeight: 600 }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#4e1f00', fontSize: 12 }} 
                tickFormatter={(value) => `${value/1000}k`}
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
      </div>

      {/* DIV3 - TOP PRODUSE VANDUTE */}
      <div className={cn(
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm row-span-2",
        // Mobile: full width
        "col-span-12",
        // Desktop: rows 6-11, cols 1-6 (6/1/12/7)
        "md:row-start-6 md:row-end-12 md:col-start-1 md:col-end-7"
      )}>
        <h2 className={cn("text-xl md:text-3xl uppercase text-cinstit-brown text-center mb-2", anton.className)}>
          Top Produse Vandute
        </h2>
        <p className="text-center text-cinstit-brown/60 text-sm mb-6 font-medium">Distributia vanzarilor pe categorii top</p>
        
        <div className="flex flex-col items-center gap-8 flex-1">
          {/* Chart */}
          <div className="w-[180px] h-[180px] md:w-[220px] md:h-[220px] shrink-0 relative">
             <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                <span className={cn("text-2xl md:text-3xl text-cinstit-brown", anton.className)}>88</span>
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

          {/* Detailed List */}
          <div className="w-full space-y-4">
            {pieData.map((item, index) => (
              <div key={index} className="flex items-center justify-between border-b border-cinstit-brown/10 pb-2 last:border-0">
                <div className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: item.color }} />
                  <div className="flex flex-col">
                    <span className="font-bold text-cinstit-brown text-sm">{item.label}</span>
                    <span className="text-xs text-cinstit-brown/60">{item.name}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="block font-bold text-cinstit-brown">{item.value} buc</span>
                  <span className="text-xs text-cinstit-brown/60">{Math.round((item.value / 88) * 100)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DIV4 - COMENZI ASTAZI */}
      <div className={cn(
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-6 flex flex-col justify-between shadow-sm row-span-2",
        // Mobile: half width
        "col-span-6",
        // Desktop: rows 6-8, cols 7-9 (6/7/9/10)
        "md:row-start-6 md:row-end-9 md:col-start-7 md:col-end-10"
      )}>
        <div className="flex justify-between items-start">
          <div className="p-2 bg-cinstit-highlight rounded-xl text-cinstit-brown">
            <ArrowUp className="w-6 h-6" />
          </div>
          <span className="text-green-600 text-sm font-bold bg-green-100 px-2 py-1 rounded-lg">+12%</span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", anton.className)}>
            Comenzi Astazi
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", anton.className)}>
            54
          </p>
          <p className="text-xs text-cinstit-brown/60 mt-1">4 in asteptare</p>
        </div>
      </div>

      {/* DIV5 - CONTURI NOI */}
      <div className={cn(
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-6 flex flex-col justify-between shadow-sm row-span-2",
        // Mobile: half width
        "col-span-6",
        // Desktop: rows 6-8, cols 10-12 (6/10/9/13)
        "md:row-start-6 md:row-end-9 md:col-start-10 md:col-end-13"
      )}>
        <div className="flex justify-between items-start">
          <div className="p-2 bg-cinstit-brown/10 rounded-xl text-cinstit-brown">
            <Users className="w-6 h-6" />
          </div>
          <span className="text-green-600 text-sm font-bold bg-green-100 px-2 py-1 rounded-lg">+2</span>
        </div>
        <div>
          <h3 className={cn("text-base md:text-lg uppercase text-cinstit-brown/70 mb-1", anton.className)}>
            Conturi Noi
          </h3>
          <p className={cn("text-4xl md:text-5xl text-cinstit-brown", anton.className)}>
            4
          </p>
           <p className="text-xs text-cinstit-brown/60 mt-1">Total: 1,204</p>
        </div>
      </div>

      {/* DIV6 - TRAFIC ASTAZI */}
      <div className={cn(
        "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-6 flex flex-col shadow-sm row-span-2",
        // Mobile: full width
        "col-span-12",
        // Desktop: rows 9-11, cols 7-12 (9/7/12/13)
        "md:row-start-9 md:row-end-12 md:col-start-7 md:col-end-13"
      )}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
          <div>
            <h3 className={cn("text-lg md:text-xl uppercase text-cinstit-brown", anton.className)}>
              Trafic Astazi
            </h3>
            <div className="flex gap-4 text-xs font-bold text-cinstit-brown/60 mt-1">
               <span className="flex items-center gap-1"><Users className="w-3 h-3"/> 2.4k Vizitatori</span>
               <span className="flex items-center gap-1"><Eye className="w-3 h-3"/> 8.5k Afisari</span>
            </div>
          </div>
          <select className="bg-transparent border border-cinstit-brown/20 rounded-lg text-xs font-bold text-cinstit-brown px-2 py-1 outline-none w-full sm:w-auto">
            <option>Azi</option>
            <option>Ieri</option>
          </select>
        </div>
        
        <div className="flex-1 w-full min-h-[150px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trafficData}>
              <Tooltip content={<CustomTooltip />} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#4e1f00', fontSize: 10 }} 
                dy={10}
                interval={1}
              />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#feba17" 
                strokeWidth={3} 
                dot={{ fill: '#4e1f00', r: 4, strokeWidth: 0 }}
                activeDot={{ r: 6, stroke: '#4e1f00', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
