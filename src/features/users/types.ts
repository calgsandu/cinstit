export type UserRole = "admin" | "staff" | "client";
export type UserStatus = "active" | "blocked";
export type RoleFilter = "all" | "admin" | "user";

export type UserAddress = {
  id: string;
  label: string;
  city: string;
  addressLine: string;
  isDefault?: boolean;
};

export type WishlistItem = {
  id: string;
  name: string;
  thumbnail: string;
  productId?: string;
  variantId?: string;
};

export type CartItem = {
  id: string;
  name: string;
  qty: number;
  price: string;
  productId?: string;
  variantId?: string;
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
