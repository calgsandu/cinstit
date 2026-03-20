"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type AdminShellUser = {
  name: string | null;
  email: string | null;
};

type SidemenuContextType = {
  isDesktopExpanded: boolean;
  setIsDesktopExpanded: (value: boolean) => void;
  toggleDesktopExpanded: () => void;
  isMobileNavOpen: boolean;
  openMobileNav: () => void;
  closeMobileNav: () => void;
  toggleMobileNav: () => void;
  adminUser: AdminShellUser | null;
};

const SidemenuContext = createContext<SidemenuContextType | undefined>(undefined);

export function SidemenuProvider({
  children,
  adminUser,
}: {
  children: ReactNode;
  adminUser: AdminShellUser | null;
}) {
  const [isDesktopExpanded, setIsDesktopExpanded] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const toggleDesktopExpanded = useCallback(() => {
    setIsDesktopExpanded((current) => !current);
  }, []);

  const openMobileNav = useCallback(() => {
    setIsMobileNavOpen(true);
  }, []);

  const closeMobileNav = useCallback(() => {
    setIsMobileNavOpen(false);
  }, []);

  const toggleMobileNav = useCallback(() => {
    setIsMobileNavOpen((current) => !current);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileNavOpen(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const value = useMemo(
    () => ({
      isDesktopExpanded,
      setIsDesktopExpanded,
      toggleDesktopExpanded,
      isMobileNavOpen,
      openMobileNav,
      closeMobileNav,
      toggleMobileNav,
      adminUser,
    }),
    [
      adminUser,
      closeMobileNav,
      isDesktopExpanded,
      isMobileNavOpen,
      openMobileNav,
      toggleDesktopExpanded,
      toggleMobileNav,
    ],
  );

  return (
    <SidemenuContext.Provider value={value}>{children}</SidemenuContext.Provider>
  );
}

export function useSidemenu() {
  const context = useContext(SidemenuContext);

  if (!context) {
    throw new Error("useSidemenu must be used within SidemenuProvider");
  }

  return context;
}
