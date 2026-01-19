import { Metadata } from 'next';
import React from 'react'

export const metadata: Metadata = {
    title: 'Admin | Cinstit',
    robots: {
      index: false,
      follow: false,
    },
  };

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="ro">
    <body>
      <h1>AdminLayout</h1>
      {children}
      <h1>AdminLayout</h1>
      <footer>
            <p>AdminLayout</p>
         </footer>
    </body>
  </html>
)}

export default AdminLayout;
