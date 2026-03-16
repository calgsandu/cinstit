import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";
import NavbarCategorySidebar from "./NavbarCategorySidebar";
import Logo from "@/components/Logo";
import { SearchInput } from "@/features/catalog";
import { getCategoriesPageData } from "@/features/catalog/server";
import { getCartSnapshot, getWishlistSnapshot } from "@/features/commerce/server";
import MobileElements, { AccountButton } from "./MobileElements";
import { NavbarProvider } from "@/features/storefront/context/NavbarContext";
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
      <nav className="sticky top-0 z-50 border-b border-cinstit-brown/12 bg-[#f2ecd8]/96 shadow-[0_14px_30px_-22px_rgba(78,31,0,0.38)] backdrop-blur-sm">
        <div className="site-container py-4">
          <div className="flex items-center lg:hidden">
            <div className="flex shrink-0 items-center">
              <Logo
                className="h-[65px] w-[55px] sm:h-[78px] sm:w-[66px]"
                imageClassName="object-left"
              />
              <div className="ml-1 sm:ml-1.5">
                <NavbarCategorySidebar categories={activeCategories} compact />
              </div>
            </div>
            <div className="mx-1.5 min-w-0 flex-1 sm:mx-2">
              <SearchInput />
            </div>
            <MobileElements
              wishlistCount={wishlistCount}
              cartCount={cartCount}
            />
          </div>

          <div className="hidden items-center gap-6 lg:flex lg:justify-between xl:gap-10">
            <div className="flex shrink-0 items-center gap-3">
              <Logo />
            </div>

            <div className="flex flex-1 items-center justify-center gap-4 xl:gap-6">
              <NavbarCategorySidebar categories={activeCategories} />
              <SearchInput />
            </div>

            <div className="flex items-center gap-3 text-cinstit-brown">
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

              <AccountButton />
            </div>
          </div>
        </div>
      </nav>
    </NavbarProvider>
  );
}

export default Navbar;
