"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type SidemenuContextType = {
  isCollapsed: boolean;
  setIsCollapsed: (value: boolean) => void;
};

const SidemenuContext = createContext<SidemenuContextType | undefined>(undefined);

export function SidemenuProvider({ children }: { children: ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(true);

  return (
    <SidemenuContext.Provider value={{ isCollapsed, setIsCollapsed }}>
      {children}
    </SidemenuContext.Provider>
  );
}

export function useSidemenu() {
  const context = useContext(SidemenuContext);

  if (!context) {
    throw new Error("useSidemenu must be used within SidemenuProvider");
  }

  return context;
}
