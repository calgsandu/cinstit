"use client";

import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
  once?: boolean;
};

export function MotionProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.72,
  distance = 26,
  once = true,
}: RevealProps) {
  void delay;
  void duration;
  void distance;
  void once;
  return <div className={className}>{children}</div>;
}

type FloatProps = {
  children: ReactNode;
  className?: string;
  duration?: number;
  delay?: number;
  distance?: number;
  rotate?: number;
};

export function Float({
  children,
  className,
  duration = 6.8,
  delay = 0,
  distance = 12,
  rotate = 1.5,
}: FloatProps) {
  void duration;
  void delay;
  void distance;
  void rotate;
  return <div className={className}>{children}</div>;
}
