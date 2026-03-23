"use client";

import { useNavbar } from "@/features/storefront/context/NavbarContext";

export default function OpenCategoriesSidebarButton() {
  const { toggleSidebar } = useNavbar();

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      className="inline-flex w-full items-center justify-center rounded-full border border-cinstit-brown/15 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown shadow-[0_14px_30px_-24px_rgba(78,31,0,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-[0_22px_40px_-22px_rgba(78,31,0,0.42)] md:w-auto cursor-pointer"
    >
      Vezi toate categoriile
    </button>
  );
}
