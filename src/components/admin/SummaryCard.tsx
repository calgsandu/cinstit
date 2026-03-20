import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { adminRaisedSurfaceClass } from "@/components/admin/admin-theme";

type SummaryCardProps = {
  icon: ReactNode;
  title: string;
  value: string;
  subtitle: string;
  className?: string;
};

export function SummaryCard({ icon, title, value, subtitle, className }: SummaryCardProps) {
  return (
    <div
      className={cn(
        adminRaisedSurfaceClass,
        "bg-white p-5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-cinstit-brown/56">
            {title}
          </p>
          <p className={cn("text-3xl font-bold text-cinstit-brown", "font-anton")}>
            {value}
          </p>
          <p className="text-sm text-cinstit-browndeschis/78">{subtitle}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white text-cinstit-brown/62">
          {icon}
        </div>
      </div>
    </div>
  );
}
