import { Metadata } from 'next';
import React from 'react';
import "../../app/globals.css";
import { Anton } from "next/font/google";
import { SidemenuProvider } from '@/context/SidemenuContext';

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

export const metadata: Metadata = {
  title: 'Admin | Cinstit',
  robots: {
    index: false,
    follow: false,
  },
};

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="ro" className={anton.variable}>
      <body className="bg-cinstit-main min-h-screen">
        <SidemenuProvider>
          <main className="min-h-screen p-4 pt-12 md:p-6 overflow-x-hidden">
            {children}
          </main>
        </SidemenuProvider>
      </body>
    </html>
  );
};

export default AdminLayout;
