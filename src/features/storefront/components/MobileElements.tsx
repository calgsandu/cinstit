"use client";

import { useNavbar } from "@/features/storefront/context/NavbarContext";
import { Heart, Menu, ShoppingCart, User, X } from "lucide-react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";

type MobileElementsProps = {
  wishlistCount: number;
  cartCount: number;
};

const MobileElements = ({
  wishlistCount,
  cartCount,
}: MobileElementsProps) => {
  const {
    hamburgerOpen,
    closeHamburgerMenu,
    handleHamburgerMobile,
  } = useNavbar();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canUseDOM = typeof document !== "undefined";
  const [overlayTop, setOverlayTop] = useState(100);

  const updateOverlayTop = useCallback(() => {
    const navElement = containerRef.current?.closest("nav");
    if (!navElement) return;
    setOverlayTop(navElement.getBoundingClientRect().bottom);
  }, []);

  useEffect(() => {
    if (!hamburgerOpen) return;

    const frameId = window.requestAnimationFrame(updateOverlayTop);
    const handleResize = () => updateOverlayTop();
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize, true);
    };
  }, [hamburgerOpen, updateOverlayTop]);

  const mobileOverlayLayer =
    canUseDOM && hamburgerOpen
      ? createPortal(
          <>
            <div
              className="fixed inset-x-0 bottom-0 z-[55] bg-black/55 transition-opacity duration-300"
              style={{ top: `${overlayTop}px` }}
              onClick={closeHamburgerMenu}
            />

            {hamburgerOpen && (
              <div
                className="fixed right-0 z-[60] w-[min(13.75rem,calc(100vw-0.25rem))] overflow-hidden rounded-bl-[1.75rem] border border-cinstit-brown/10 bg-cinstit-secondary/98 shadow-[0_20px_34px_-20px_rgba(78,31,0,0.35)] backdrop-blur-sm"
                style={{ top: `${overlayTop}px` }}
              >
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

                  <Link
                    href="/account"
                    onClick={closeHamburgerMenu}
                    className="flex items-center gap-4 rounded-[1.15rem] p-3 text-cinstit-brown transition hover:bg-white/45"
                  >
                    <User className="w-6 h-6" />
                    <span className="font-semibold">Contul Meu</span>
                  </Link>
                </div>
              </div>
            )}
          </>,
          document.body,
        )
      : null;

  return (
    <div ref={containerRef} className="flex items-center gap-1.5 text-cinstit-brown sm:gap-2 lg:hidden">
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

export const AccountButton = () => {
  const buttonClassName =
    "flex h-12 w-12 items-center justify-center rounded-full border border-transparent bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] transition hover:bg-cinstit-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30";

  return (
    <Link href="/account" aria-label="Contul meu" className={buttonClassName}>
      <User className="h-5 w-5" />
    </Link>
  );
};

export default MobileElements;
