import { cn } from "@/lib/utils";

type StatChipProps = {
  label: string;
  value: string;
  accent?: string;
  className?: string;
};

export function StatChip({ label, value, accent, className }: StatChipProps) {
  return (
    <div className={cn("w-full", className)}>
      <div className="h-full rounded-[22px] border-2 border-cinstit-brown/30 bg-white/90 px-4 py-3 text-center flex flex-col justify-center">
        <p
          className={cn(
            "text-[0.6rem] uppercase tracking-[0.32em] text-cinstit-brown/60",
            "font-anton",
          )}
        >
          {label}
        </p>
        <p
          className={cn(
            "text-2xl leading-tight",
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
