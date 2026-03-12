"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type NavbarContextValue = {
  isSidebarOpen: boolean;
  activeCategory: string | null;
  searchOpen: boolean;
  hamburgerOpen: boolean;
  closeMobileOverlays: () => void;
  closeHamburgerMenu: () => void;
  closeAllNavbarOverlays: () => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
  handleCategoryClick: (slug: string) => void;
  backToCategories: () => void;
  handleSearchMobile: () => void;
  handleHamburgerMobile: () => void;
};

const NavbarContext = createContext<NavbarContextValue | null>(null);

export function NavbarProvider({ children }: { children: ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hamburgerOpen, setHamburgerOpen] = useState(false);

  const toggleSidebar = useCallback(() => {
    setSearchOpen(false);
    setHamburgerOpen(false);
    setSidebarOpen((prev) => {
      const next = !prev;
      if (!next) {
        setActiveCategory(null);
      }
      return next;
    });
  }, []);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    setActiveCategory(null);
  }, []);

  const handleCategoryClick = useCallback((slug: string) => {
    setActiveCategory(slug);
  }, []);

  const backToCategories = useCallback(() => {
    setActiveCategory(null);
  }, []);

  const handleSearchMobile = useCallback(() => {
    setSidebarOpen(false);
    setActiveCategory(null);
    setHamburgerOpen(false);
    setSearchOpen((prev) => !prev);
  }, []);

  const handleHamburgerMobile = useCallback(() => {
    setSearchOpen(false);
    setSidebarOpen(false);
    setActiveCategory(null);
    setHamburgerOpen((prev) => !prev);
  }, []);

  const closeMobileOverlays = useCallback(() => {
    setSearchOpen(false);
    setHamburgerOpen(false);
  }, []);

  const closeHamburgerMenu = useCallback(() => {
    setHamburgerOpen(false);
  }, []);

  const closeAllNavbarOverlays = useCallback(() => {
    setSearchOpen(false);
    setHamburgerOpen(false);
    setSidebarOpen(false);
    setActiveCategory(null);
  }, []);

  const value = useMemo<NavbarContextValue>(
    () => ({
      isSidebarOpen,
      activeCategory,
      searchOpen,
      hamburgerOpen,
      closeMobileOverlays,
      closeHamburgerMenu,
      closeAllNavbarOverlays,
      toggleSidebar,
      closeSidebar,
      handleCategoryClick,
      backToCategories,
      handleSearchMobile,
      handleHamburgerMobile,
    }),
    [
      isSidebarOpen,
      activeCategory,
      searchOpen,
      hamburgerOpen,
      toggleSidebar,
      closeSidebar,
      closeMobileOverlays,
      closeHamburgerMenu,
      closeAllNavbarOverlays,
      handleCategoryClick,
      backToCategories,
      handleSearchMobile,
      handleHamburgerMobile,
    ],
  );

  return <NavbarContext.Provider value={value}>{children}</NavbarContext.Provider>;
}

export function useNavbar() {
  const context = useContext(NavbarContext);
  if (!context) {
    throw new Error("useNavbar must be used inside NavbarProvider");
  }
  return context;
}
