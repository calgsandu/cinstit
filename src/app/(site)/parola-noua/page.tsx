import { Suspense } from "react";
import type { Metadata } from "next";
import { PasswordResetForm } from "@/features/storefront";

export const metadata: Metadata = {
  title: "Parolă nouă",
  robots: { index: false, follow: false },
};

export default function PasswordResetPage() {
  return (
    <main className="min-h-screen bg-cinstit-secondary px-4 py-16">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-anton text-4xl leading-none text-cinstit-brown md:text-5xl">
          Parolă nouă
        </h1>
        <p className="mt-3 max-w-[56ch] text-base leading-7 text-cinstit-browndeschis/86">
          Alege parola cu care intri de acum în cont.
        </p>

        <div className="mt-8">
          <Suspense fallback={null}>
            <PasswordResetForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
