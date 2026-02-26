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
  setHamburgerOpen: (value: boolean) => void;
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
    setSearchOpen((prev) => !prev);
    setHamburgerOpen(false);
  }, []);

  const handleHamburgerMobile = useCallback(() => {
    setHamburgerOpen((prev) => !prev);
    setSearchOpen(false);
  }, []);

  const value = useMemo<NavbarContextValue>(
    () => ({
      isSidebarOpen,
      activeCategory,
      searchOpen,
      hamburgerOpen,
      setHamburgerOpen,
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
