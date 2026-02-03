import type { UserRole, UserStatus } from "./types";

export const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  staff: "Staff",
  client: "User",
};

export const statusLabels: Record<UserStatus, string> = {
  active: "Activ",
  blocked: "Blocat",
};

export const statusColors: Record<UserStatus, string> = {
  active: "bg-green-100 text-green-800 border-green-300",
  blocked: "bg-red-100 text-red-800 border-red-300",
};

export const roleBadgeColors: Record<UserRole, string> = {
  admin: "bg-[#4e1f00]/10 text-[#4e1f00] border-[#4e1f00]/30",
  staff: "bg-[#feba17]/20 text-[#7a4800] border-[#feba17]/50",
  client: "bg-[#f5f0eb] text-[#77543a] border-[#d1b197]",
};
