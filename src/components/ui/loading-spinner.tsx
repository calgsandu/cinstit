import { cn } from "@/lib/utils";

type LoadingSpinnerProps = {
  className?: string;
};

export function LoadingSpinner({ className }: LoadingSpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block h-7 w-7 animate-spin rounded-full border-2 border-cinstit-brown/25 border-t-cinstit-brown",
        className,
      )}
    />
  );
}
