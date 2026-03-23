import Logo from "@/components/Logo";

/**
 * Static navbar placeholder rendered while the real Navbar (which fetches
 * categories, cart count, wishlist count, and auth state) is loading.
 *
 * Must match the real Navbar's height exactly to avoid CLS.
 */
export default function NavbarSkeleton() {
  return (
    <nav className="sticky top-0 z-50 border-b border-cinstit-brown/12 bg-[#f2ecd8]/96 shadow-[0_14px_30px_-22px_rgba(78,31,0,0.38)] backdrop-blur-sm">
      <div className="site-container py-4">
        {/* Mobile */}
        <div className="flex items-center lg:hidden">
          <div className="flex shrink-0 items-center">
            <Logo
              className="h-[65px] w-[55px] sm:h-[78px] sm:w-[66px]"
              imageClassName="object-left"
            />
            <div className="ml-1 sm:ml-1.5">
              <div className="h-9 w-24 animate-pulse rounded-full bg-cinstit-brown/8" />
            </div>
          </div>
          <div className="mx-1.5 min-w-0 flex-1 sm:mx-2">
            <div className="h-10 w-full animate-pulse rounded-full bg-cinstit-brown/8" />
          </div>
          <div className="flex items-center gap-1">
            <div className="h-10 w-10 animate-pulse rounded-full bg-cinstit-brown/8" />
            <div className="h-10 w-10 animate-pulse rounded-full bg-cinstit-brown/8" />
            <div className="h-10 w-10 animate-pulse rounded-full bg-cinstit-brown/8" />
          </div>
        </div>

        {/* Desktop */}
        <div className="hidden items-center gap-6 lg:flex lg:justify-between xl:gap-10">
          <div className="flex shrink-0 items-center gap-3">
            <Logo />
          </div>
          <div className="flex flex-1 items-center justify-center gap-4 xl:gap-6">
            <div className="h-10 w-28 animate-pulse rounded-full bg-cinstit-brown/8" />
            <div className="h-10 max-w-md flex-1 animate-pulse rounded-full bg-cinstit-brown/8" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 animate-pulse rounded-full bg-cinstit-brown/8" />
            <div className="h-12 w-12 animate-pulse rounded-full bg-cinstit-brown/8" />
            <div className="h-12 w-12 animate-pulse rounded-full bg-cinstit-brown/8" />
          </div>
        </div>
      </div>
    </nav>
  );
}
