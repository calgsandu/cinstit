"use client";

import { useNavbar } from "@/context/NavbarContext";
import { Heart, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import Link from "next/link";
import { createPortal } from "react-dom";

type MobileElementsProps = {
  wishlistCount: number;
  cartCount: number;
  isAuthenticated: boolean;
};

const MobileElements = ({
  wishlistCount,
  cartCount,
  isAuthenticated,
}: MobileElementsProps) => {
  const {
    searchOpen,
    hamburgerOpen,
    closeMobileOverlays,
    closeHamburgerMenu,
    handleSearchMobile,
    handleHamburgerMobile,
    openAccountDialog,
  } = useNavbar();
  const canUseDOM = typeof document !== "undefined";

  const mobileOverlayLayer =
    canUseDOM && (searchOpen || hamburgerOpen)
      ? createPortal(
          <>
            <div
              className="fixed inset-x-0 bottom-0 top-[100px] z-[55] bg-black/55 transition-opacity duration-300 sm:top-[122px]"
              onClick={closeMobileOverlays}
            />

            {searchOpen && (
              <div className="fixed inset-x-0 top-[100px] z-[60] border-t border-cinstit-brown/8 bg-cinstit-secondary/98 px-4 py-3 shadow-[0_18px_30px_-20px_rgba(78,31,0,0.28)] backdrop-blur-sm sm:top-[122px]">
                <div className="mx-auto w-full max-w-none">
                  <form
                    action="/search"
                    method="get"
                    className="flex w-full items-center rounded-full border border-cinstit-brown/10 bg-white/92 px-4 py-3 shadow-[0_12px_24px_-18px_rgba(78,31,0,0.2)] transition focus-within:border-cinstit-brown/15 focus-within:ring-2 focus-within:ring-cinstit-brown/15"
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
              <div className="fixed right-0 top-[100px] z-[60] w-[min(13.75rem,calc(100vw-0.25rem))] overflow-hidden rounded-bl-[1.75rem] border border-cinstit-brown/10 bg-cinstit-secondary/98 shadow-[0_20px_34px_-20px_rgba(78,31,0,0.35)] backdrop-blur-sm sm:top-[122px]">
                <div className="flex flex-col gap-1 p-3">
                  <Link href="/wishlist" onClick={closeHamburgerMenu}>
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

                  <Link href="/cart" onClick={closeHamburgerMenu}>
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

                  {isAuthenticated ? (
                    <Link
                      href="/account"
                      onClick={closeHamburgerMenu}
                      className="flex items-center gap-4 rounded-[1.15rem] p-3 text-cinstit-brown transition hover:bg-white/45"
                    >
                      <User className="w-6 h-6" />
                      <span className="font-semibold">Contul Meu</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        closeHamburgerMenu();
                        openAccountDialog();
                      }}
                      className="flex w-full items-center gap-4 rounded-[1.15rem] p-3 text-left text-cinstit-brown transition hover:bg-white/45"
                    >
                      <User className="w-6 h-6" />
                      <span className="font-semibold">Contul Meu</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </>,
          document.body,
        )
      : null;

  return (
    <div className="flex items-center gap-1.5 text-cinstit-brown sm:gap-2 lg:hidden">
      <button
        type="button"
        onClick={handleSearchMobile}
        aria-label={searchOpen ? "Inchide cautarea" : "Deschide cautarea"}
        aria-pressed={searchOpen}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 sm:h-12 sm:w-12 ${
          searchOpen
            ? "border-cinstit-brown/15 bg-cinstit-secondary shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] ring-2 ring-cinstit-brown/12"
            : "border-transparent bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] hover:bg-cinstit-secondary/70"
        }`}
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
        aria-pressed={hamburgerOpen}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 sm:h-12 sm:w-12 ${
          hamburgerOpen
            ? "border-cinstit-brown/15 bg-cinstit-secondary shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] ring-2 ring-cinstit-brown/12"
            : "border-transparent bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] hover:bg-cinstit-secondary/70"
        }`}
      >
        {hamburgerOpen ? (
          <X className="h-5 w-5 sm:h-6 sm:w-6" />
        ) : (
          <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
        )}
      </button>
      {mobileOverlayLayer}
    </div>
  );
};

export const AccountButton = ({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) => {
  const { accountDialogOpen, openAccountDialog } = useNavbar();
  const buttonClassName = `flex h-12 w-12 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 ${
    accountDialogOpen
      ? "border-cinstit-brown/15 bg-cinstit-secondary shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] ring-2 ring-cinstit-brown/12"
      : "border-transparent bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] hover:bg-cinstit-secondary/70"
  }`;

  if (isAuthenticated) {
    return (
      <Link href="/account" aria-label="Contul meu" className={buttonClassName}>
        <User className="h-5 w-5" />
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={openAccountDialog}
      aria-label="Deschide contul"
      aria-pressed={accountDialogOpen}
      className={buttonClassName}
    >
      <User className="h-5 w-5" />
    </button>
  );
};

export default MobileElements;
