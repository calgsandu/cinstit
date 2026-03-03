"use client";

import { useNavbar } from "@/context/NavbarContext";
import { Heart, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import Link from "next/link";

type MobileElementsProps = {
  wishlistCount: number;
  cartCount: number;
};

const MobileElements = ({ wishlistCount, cartCount }: MobileElementsProps) => {
  const {
    searchOpen,
    hamburgerOpen,
    setHamburgerOpen,
    handleSearchMobile,
    handleHamburgerMobile,
  } = useNavbar();

  return (
    <div className="flex items-center gap-1.5 text-cinstit-brown sm:gap-2 lg:hidden">
      <button
        type="button"
        onClick={handleSearchMobile}
        aria-label={searchOpen ? "Inchide cautarea" : "Deschide cautarea"}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] sm:h-12 sm:w-12"
      >
        {searchOpen ? (
          <X className="h-5 w-5 sm:h-6 sm:w-6" />
        ) : (
          <Search className="h-5 w-5 sm:h-6 sm:w-6" />
        )}
      </button>
      <button
        type="button"
        onClick={handleHamburgerMobile}
        aria-label={hamburgerOpen ? "Inchide meniul" : "Deschide meniul"}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] sm:h-12 sm:w-12"
      >
        {hamburgerOpen ? (
          <X className="h-5 w-5 sm:h-6 sm:w-6" />
        ) : (
          <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
        )}
      </button>

      {searchOpen && (
        <div className="fixed inset-x-0 top-[100px] z-40 border-t border-cinstit-brown/8 bg-cinstit-secondary/98 px-4 py-3 shadow-[0_18px_30px_-20px_rgba(78,31,0,0.28)] backdrop-blur-sm sm:top-[122px]">
          <div className="mx-auto w-full max-w-none">
            <form
              action="/search"
              method="get"
              className="flex w-full items-center rounded-full border border-cinstit-brown/10 bg-white/92 px-4 py-3 shadow-[0_12px_24px_-18px_rgba(78,31,0,0.2)]"
            >
              <Search className="mr-2 h-5 w-5 text-cinstit-brown/75" />
              <input
                type="text"
                name="q"
                placeholder="Cauta produsul dorit"
                className="w-full bg-transparent font-semibold text-cinstit-brown outline-none placeholder:text-cinstit-brown/45"
              />
            </form>
          </div>
        </div>
      )}

      {hamburgerOpen && (
        <div className="fixed right-0 top-[100px] z-50 w-[min(18rem,calc(100vw-0.25rem))] overflow-hidden rounded-bl-[1.75rem] border border-cinstit-brown/10 bg-cinstit-secondary/98 shadow-[0_20px_34px_-20px_rgba(78,31,0,0.35)] backdrop-blur-sm sm:top-[122px]">
          <div className="flex flex-col gap-1 p-3">
            <Link href="/wishlist" onClick={() => setHamburgerOpen(false)}>
              <div className="flex cursor-pointer items-center gap-4 rounded-[1.15rem] p-3 text-cinstit-brown transition hover:bg-white/45">
                <div className="relative">
                  <Heart className="w-6 h-6" />
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-cinstit-main text-[10px] font-bold text-cinstit-brown">
                    {wishlistCount}
                  </span>
                </div>
                <span className="font-semibold">Lista Dorințe</span>
              </div>
            </Link>

            <Link href="/cart" onClick={() => setHamburgerOpen(false)}>
              <div className="flex cursor-pointer items-center gap-4 rounded-[1.15rem] p-3 text-cinstit-brown transition hover:bg-white/45">
                <div className="relative">
                  <ShoppingCart className="w-6 h-6" />
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-cinstit-main text-[10px] font-bold text-cinstit-brown">
                    {cartCount}
                  </span>
                </div>
                <span className="font-semibold">Coșul Meu</span>
              </div>
            </Link>

            <Link href="/account" onClick={() => setHamburgerOpen(false)}>
              <div className="flex cursor-pointer items-center gap-4 rounded-[1.15rem] p-3 text-cinstit-brown transition hover:bg-white/45">
                <User className="w-6 h-6" />
                <span className="font-semibold">Contul Meu</span>
              </div>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileElements;
