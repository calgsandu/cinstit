import Link from "next/link";
import { Heart, ShoppingCart, User } from "lucide-react";
import NavbarCategorySidebar from "./NavbarCategorySidebar";
import Logo from "./Logo";
import SearchInput from "./SearchInput";
import MobileElements from "./MobileElements";
import { NavbarProvider } from "@/context/NavbarContext";
import { getCategoriesPageData } from "@/lib/services/categories";
import { getWishlistSnapshot } from "@/lib/services/wishlist";
import { getCartSnapshot } from "@/lib/services/cart";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";

async function Navbar() {
  const [categoriesData, userId] = await Promise.all([
    getCategoriesPageData(),
    getExistingEffectiveUserId(),
  ]);
  const { categories } = categoriesData;
  const [wishlistSnapshot, cartSnapshot] = userId
    ? await Promise.all([getWishlistSnapshot(userId), getCartSnapshot(userId)])
    : [{ items: [] }, { items: [], subtotal: 0, totalQuantity: 0 }];

  const activeCategories = categories.filter(
    (category) => category.isActive !== false,
  );
  const wishlistCount = wishlistSnapshot.items.length;
  const cartCount = cartSnapshot.totalQuantity;

  return (
    <NavbarProvider>
      <nav className="bg-cinstit-main px-6 py-5 flex items-center justify-between shadow-md relative z-50">
        <div className="flex items-center gap-3">
          <Logo />
        </div>

        <div className="flex items-center gap-4 flex-1 justify-center">
          <NavbarCategorySidebar categories={activeCategories} />
          <SearchInput />
        </div>

        <div className="hidden md:flex items-center gap-6 text-cinstit-brown">
          <Link href="/wishlist" className="relative">
            <Heart className="w-7 h-7" />
            <span className="absolute -top-2 -right-2 bg-cinstit-secondary text-cinstit-brown text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shadow">
              {wishlistCount}
            </span>
          </Link>

          <Link href="/cart" className="relative">
            <ShoppingCart className="w-7 h-7" />
            <span className="absolute -top-2 -right-2 bg-cinstit-secondary text-cinstit-brown text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shadow">
              {cartCount}
            </span>
          </Link>

          <Link href="/account">
            <User className="w-7 h-7" />
          </Link>
        </div>

        <MobileElements wishlistCount={wishlistCount} cartCount={cartCount} />
      </nav>
    </NavbarProvider>
  );
}

export default Navbar;
