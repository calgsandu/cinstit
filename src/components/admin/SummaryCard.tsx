import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SummaryCardProps = {
  icon: ReactNode;
  title: string;
  value: string;
  subtitle: string;
  className?: string;
};

export function SummaryCard({ icon, title, value, subtitle, className }: SummaryCardProps) {
  return (
    <div className={cn("bg-white rounded-2xl p-5 border border-cinstit-brown/10", className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
            {title}
          </p>
          <p className={cn("text-3xl font-bold text-cinstit-brown", "font-anton")}>
            {value}
          </p>
          <p className="text-sm text-cinstit-brown/70">{subtitle}</p>
        </div>
        <div className="text-cinstit-brown/50">{icon}</div>
      </div>
    </div>
  );
}
