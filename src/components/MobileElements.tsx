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
    <div className="flex md:hidden items-center gap-3 text-cinstit-brown">
      <button onClick={handleSearchMobile}>
        {searchOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <Search className="w-6 h-6" />
        )}
      </button>
      <button onClick={handleHamburgerMobile}>
        {hamburgerOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <Menu className="w-6 h-6" />
        )}
      </button>

      {searchOpen && (
        <div className="absolute top-full left-0 w-full px-5 py-4 bg-cinstit-main shadow-md z-40">
          <div className="relative">
            <form
              action="/search"
              method="get"
              className="flex items-center bg-cinstit-secondary px-5 py-3 rounded-full w-full"
            >
              <Search className="text-cinstit-brown opacity-80 w-5 h-5 mr-2" />
              <input
                type="text"
                name="q"
                placeholder="Cauta produsul dorit"
                className="w-full bg-transparent outline-none text-cinstit-brown placeholder:text-cinstit-brown/50 font-semibold"
              />
            </form>
          </div>
        </div>
      )}

      {hamburgerOpen && (
        <div className="absolute top-full right-0 bg-cinstit-secondary shadow-lg rounded-bl-2xl z-50 overflow-hidden">
          <div className="flex flex-col gap-1 p-4 min-w-[200px]">
            <Link href="/wishlist" onClick={() => setHamburgerOpen(false)}>
              <div className="flex items-center gap-4 p-3 rounded-lg cursor-pointer text-cinstit-brown">
                <div className="relative">
                  <Heart className="w-6 h-6" />
                  <span className="absolute -top-1 -right-1 bg-cinstit-main  text-cinstit-brown text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {wishlistCount}
                  </span>
                </div>
                <span className="font-semibold">Lista Dorințe</span>
              </div>
            </Link>

            <Link href="/cart">
              <div className="flex items-center gap-4 p-3 rounded-lg cursor-pointer text-cinstit-brown">
                <div className="relative">
                  <ShoppingCart className="w-6 h-6" />
                  <span className="absolute -top-1 -right-1 bg-cinstit-main  text-cinstit-brown text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {cartCount}
                  </span>
                </div>
                <span className="font-semibold">Coșul Meu</span>
              </div>
            </Link>

            <Link href="/account">
              <div className="flex items-center gap-4 p-3 rounded-lg cursor-pointer text-cinstit-brown">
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
