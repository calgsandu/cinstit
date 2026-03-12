export type UserRole = "admin" | "user";
export type RoleFilter = "all" | UserRole;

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
  banned: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  avatarColor?: string;
  lastLogin?: string;
  addresses?: UserAddress[];
  wishlist?: WishlistItem[];
  cart?: CartItem[];
};
