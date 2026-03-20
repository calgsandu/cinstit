import { cn } from "@/lib/utils";
import { adminRaisedSurfaceClass } from "@/components/admin/admin-theme";

type StatChipProps = {
  label: string;
  value: string;
  accent?: string;
  className?: string;
};

export function StatChip({ label, value, accent, className }: StatChipProps) {
  return (
    <div className={cn("w-full", className)}>
      <div
        className={cn(
          adminRaisedSurfaceClass,
          "flex h-full flex-col justify-center rounded-[1.35rem] px-2 py-2 text-center sm:px-4 sm:py-3",
        )}
      >
        <p
          className={cn(
            "text-[0.52rem] uppercase tracking-[0.2em] text-cinstit-brown/56 sm:text-[0.6rem] sm:tracking-[0.32em]",
            "font-anton",
          )}
        >
          {label}
        </p>
        <p
          className={cn(
            "text-xl sm:text-2xl leading-tight",
            accent ?? "text-cinstit-brown",
            "font-anton",
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
