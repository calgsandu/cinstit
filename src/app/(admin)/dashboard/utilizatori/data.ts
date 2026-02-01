export type UserRole = "admin" | "staff" | "client";
export type UserStatus = "active" | "blocked";
export type RoleFilter = "all" | "admin" | "user";

type UserAddress = {
  id: string;
  label: string;
  city: string;
  addressLine: string;
  isDefault?: boolean;
};

type WishlistItem = {
  id: string;
  name: string;
  thumbnail: string;
};

type CartItem = {
  id: string;
  name: string;
  qty: number;
  price: string;
};

export type AdminUser = {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  lastLogin?: string;
  avatarColor: string;
  addresses: UserAddress[];
  wishlist: WishlistItem[];
  cart: CartItem[];
};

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

export const formatDate = (value?: string) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("ro-RO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};
