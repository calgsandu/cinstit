import { cn } from "@/lib/utils";

type InfoRowProps = {
  label: string;
  value: string | number;
  align?: "left" | "right";
  className?: string;
};

export function InfoRow({ label, value, align = "left", className }: InfoRowProps) {
  return (
    <div className={cn("w-full min-w-0", align === "right" && "text-right", className)}>
      <p className="text-[0.6rem] uppercase tracking-[0.3em] text-cinstit-brown/50">
        {label}
      </p>
      <p className="text-sm font-semibold text-cinstit-brown break-words">
        {value}
      </p>
    </div>
  );
}
