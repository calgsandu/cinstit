import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";
import NavbarCategorySidebar from "./NavbarCategorySidebar";
import Logo from "./Logo";
import SearchInput from "./SearchInput";
import MobileElements, { AccountButton } from "./MobileElements";
import NavbarAccountDialog from "./NavbarAccountDialog";
import { NavbarProvider } from "@/context/NavbarContext";
import { getCategoriesPageData } from "@/lib/services/categories";
import { getWishlistSnapshot } from "@/lib/services/wishlist";
import { getCartSnapshot } from "@/lib/services/cart";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";

async function Navbar() {
  const [categoriesData, userId, authenticatedUserId] = await Promise.all([
    getCategoriesPageData(),
    getExistingEffectiveUserId(),
    getAuthenticatedUserId(),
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
  const isAuthenticated = Boolean(authenticatedUserId);

  return (
    <NavbarProvider>
      <nav className="sticky top-0 z-50 border-b border-cinstit-brown/12 bg-[#f2ecd8]/96 shadow-[0_14px_30px_-22px_rgba(78,31,0,0.38)] backdrop-blur-sm">
        <div className="site-container relative flex items-center gap-3 py-4 lg:justify-between lg:gap-4">
          <div className="flex shrink-0 items-center gap-3">
            <Logo />
          </div>

          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 lg:hidden">
            <NavbarCategorySidebar categories={activeCategories} />
          </div>

          <div className="hidden flex-1 items-center justify-center gap-2 sm:gap-4 lg:flex">
            <NavbarCategorySidebar categories={activeCategories} />
            <SearchInput />
          </div>

          <div className="hidden items-center gap-3 text-cinstit-brown lg:flex">
            <Link
              href="/wishlist"
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)]"
            >
              <Heart className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-cinstit-main text-[10px] font-bold text-cinstit-brown">
                {wishlistCount}
              </span>
            </Link>

            <Link
              href="/cart"
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)]"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-cinstit-main text-[10px] font-bold text-cinstit-brown">
                {cartCount}
              </span>
            </Link>

            <AccountButton isAuthenticated={isAuthenticated} />
          </div>

          <div className="absolute inset-y-0 right-2 flex shrink-0 items-center sm:right-3 lg:static lg:translate-y-0">
            <MobileElements
              wishlistCount={wishlistCount}
              cartCount={cartCount}
              isAuthenticated={isAuthenticated}
            />
          </div>
        </div>
      </nav>
      <NavbarAccountDialog />
    </NavbarProvider>
  );
}

export default Navbar;
