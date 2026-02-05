import { Metadata } from "next";
import React from "react";
import { SidemenuProvider } from "@/context/admin/SidemenuContext";

export const metadata: Metadata = {
  title: "Admin | Cinstit",
  robots: {
    index: false,
    follow: false,
  },
};

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidemenuProvider>
      <div className="bg-cinstit-main min-h-screen">
        <main className="min-h-screen p-4 pt-12 md:p-6 overflow-x-hidden">
          {children}
        </main>
      </div>
    </SidemenuProvider>
  );
};

export default AdminLayout;
