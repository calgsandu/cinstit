import type { UserRole } from "./types";

export const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  user: "User",
};

export const roleBadgeColors: Record<UserRole, string> = {
  admin: "bg-[#4e1f00]/10 text-[#4e1f00] border-[#4e1f00]/30",
  user: "bg-[#f5f0eb] text-[#77543a] border-[#d1b197]",
};

export const banLabels = {
  true: "Blocat",
  false: "Activ",
} as const;

export const banColors = {
  true: "bg-red-100 text-red-800 border-red-300",
  false: "bg-green-100 text-green-800 border-green-300",
} as const;
