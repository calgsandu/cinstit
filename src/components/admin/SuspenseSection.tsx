import { Suspense, type ReactNode } from "react";

type SuspenseSectionProps = {
  fallback: ReactNode;
  children: ReactNode;
};

export function SuspenseSection({ fallback, children }: SuspenseSectionProps) {
  return <Suspense fallback={fallback}>{children}</Suspense>;
}
