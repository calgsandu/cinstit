"use client";

import { useNavbar } from "@/features/storefront/context/NavbarContext";

export default function OpenCategoriesSidebarButton() {
  const { toggleSidebar } = useNavbar();

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-cinstit-brown/15 bg-white px-5 py-2.5 text-sm font-semibold text-cinstit-brown transition hover:bg-white/95 md:py-3"
    >
      <span className="sm:hidden">Vezi toate</span>
      <span className="hidden sm:inline">Vezi toate categoriile</span>
    </button>
  );
}
