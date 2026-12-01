import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 26699 -> "26.699" (separator de mii ca in titlurile de pagina). */
export function formatPrice(value: number | string) {
  return Number(value).toLocaleString("ro-RO", { maximumFractionDigits: 2 });
}
