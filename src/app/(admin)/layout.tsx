import { Metadata } from "next";
import React from "react";
import { SidemenuProvider } from "@/components/admin/SidemenuContext";
import { AdminToastProvider } from "@/components/admin/AdminToastProvider";
import { requireAuthenticatedAdminUser } from "@/lib/server/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin | Cinstit",
  robots: {
    index: false,
    follow: false,
  },
};

const AdminLayout = async ({ children }: { children: React.ReactNode }) => {
  const adminUser = await requireAuthenticatedAdminUser();

  return (
    <SidemenuProvider
      adminUser={{
        name: adminUser.name,
        email: adminUser.email,
      }}
    >
      <div className="min-h-screen bg-[#f6efdd]">
        <AdminToastProvider />
        <main className="min-h-screen overflow-x-hidden px-3 py-4 md:px-6 md:py-6">
          {children}
        </main>
      </div>
    </SidemenuProvider>
  );
};

export default AdminLayout;
