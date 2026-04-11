"use client";

import { useNavbar } from "@/features/storefront/context/NavbarContext";
import { Heart, Menu, ShoppingCart, User, X } from "lucide-react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthDialog } from "@/features/storefront/context/AuthDialogContext";
import SmartTooltip from "@/components/site/SmartTooltip";

type MobileElementsProps = {
  wishlistCount: number;
  cartCount: number;
  authenticated?: boolean;
};

const MobileElements = ({
  wishlistCount,
  cartCount,
  authenticated = false,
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

  useEffect(() => {
    if (!hamburgerOpen) return;

    const handleViewportChange = () => {
      if (window.innerWidth >= 1024) {
        closeHamburgerMenu();
      }
    };

    window.addEventListener("resize", handleViewportChange);
    handleViewportChange();

    return () => {
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [hamburgerOpen, closeHamburgerMenu]);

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
                className="fixed right-0 z-[60] w-fit min-w-[9.75rem] max-w-[calc(100vw-0.25rem)] overflow-hidden rounded-bl-[1.75rem] border border-cinstit-brown/10 bg-cinstit-secondary/98 shadow-[0_20px_34px_-20px_rgba(78,31,0,0.35)] backdrop-blur-sm"
                style={{ top: `${overlayTop}px` }}
              >
                <div className="flex flex-col gap-0.5 p-2">
                  <Link href="/wishlist" onClick={closeHamburgerMenu}>
                    <div className="flex cursor-pointer items-center gap-3 rounded-[1.15rem] p-2.5 text-cinstit-brown transition hover:bg-white/45">
                      <div className="relative">
                        <Heart className="w-6 h-6" />
                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-cinstit-main text-[10px] font-bold text-cinstit-brown">
                          {wishlistCount}
                        </span>
                      </div>
                      <span className="font-semibold">Favorite</span>
                    </div>
                  </Link>

                  <Link href="/cart" onClick={closeHamburgerMenu}>
                    <div className="flex cursor-pointer items-center gap-3 rounded-[1.15rem] p-2.5 text-cinstit-brown transition hover:bg-white/45">
                      <div className="relative">
                        <ShoppingCart className="w-6 h-6" />
                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-cinstit-main text-[10px] font-bold text-cinstit-brown">
                          {cartCount}
                        </span>
                      </div>
                      <span className="font-semibold">Coș</span>
                    </div>
                  </Link>

                  <MobileAccountLink
                    authenticated={authenticated}
                    onNavigate={closeHamburgerMenu}
                  />
                </div>
              </div>
            )}
          </>,
          document.body,
        )
      : null;

  return (
    <div ref={containerRef} className="flex items-center gap-1.5 text-cinstit-brown sm:gap-2 lg:hidden">
      <div className="group relative inline-flex items-center justify-center">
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
        {!hamburgerOpen ? <SmartTooltip>Meniu</SmartTooltip> : null}
      </div>
      {mobileOverlayLayer}
    </div>
  );
};

export const AccountButton = ({
  withHoverLabel = false,
  authenticated = false,
  onNavigate,
}: {
  withHoverLabel?: boolean;
  authenticated?: boolean;
  onNavigate?: () => void;
}) => {
  const router = useRouter();
  const { openAuthDialog } = useAuthDialog();

  const buttonClassName =
    "flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-transparent bg-white shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)] transition hover:bg-cinstit-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30";

  const tooltipClassName =
    "pointer-events-none absolute top-full z-10 mt-2 rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown opacity-0 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 group-hover:opacity-100";

  const handleClick = () => {
    if (authenticated) {
      onNavigate?.();
      router.push("/account");
      return;
    }

    openAuthDialog({
      mode: "sign-in",
      redirectTo: "/account",
    });
  };

  return (
    <button
      type="button"
      aria-label="Contul meu"
      onClick={handleClick}
      className={withHoverLabel ? "group relative flex items-center justify-center" : ""}
    >
      <span className={buttonClassName}>
        <User className="h-5 w-5" />
      </span>
      {withHoverLabel ? (
        <span className={tooltipClassName}>Cont</span>
      ) : null}
    </button>
  );
};

const MobileAccountLink = ({
  authenticated,
  onNavigate,
}: {
  authenticated: boolean;
  onNavigate: () => void;
}) => {
  const { openAuthDialog } = useAuthDialog();

  return (
    <>
      {authenticated ? (
        <Link
          href="/account"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-[1.15rem] p-2.5 text-cinstit-brown transition hover:bg-white/45"
        >
          <User className="w-6 h-6" />
          <span className="font-semibold">Cont</span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => {
            onNavigate();
            openAuthDialog({
              mode: "sign-in",
              redirectTo: "/account",
            });
          }}
          className="flex w-full items-center gap-3 rounded-[1.15rem] p-2.5 text-left text-cinstit-brown transition hover:bg-white/45"
        >
          <User className="w-6 h-6" />
          <span className="font-semibold">Conectare</span>
        </button>
      )}
    </>
  );
};

export default MobileElements;
