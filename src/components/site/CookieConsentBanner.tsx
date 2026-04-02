"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { complianceLinks } from "@/lib/site/compliance";

const STORAGE_KEY = "cookie_consent_v1";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const show = () => setVisible(true);
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        show();
      }
    } catch {
      // localStorage unavailable (private browsing, etc.)
    }
  }, []);

  const save = (value: "accepted" | "necessary") => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // ignore
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Consimtamant cookie-uri"
      className="fixed bottom-4 left-4 right-4 z-50 max-w-md rounded-[1.75rem] border border-cinstit-brown/10 bg-white p-5 shadow-[0_24px_60px_-20px_rgba(78,31,0,0.22)] sm:left-auto sm:right-6 sm:bottom-6"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-cinstit-brown">Cookies si confidentialitate</p>
        <button
          type="button"
          onClick={() => save("necessary")}
          className="shrink-0 rounded-full p-1 text-cinstit-browndeschis/60 transition hover:bg-cinstit-secondary hover:text-cinstit-brown"
          aria-label="Inchide (accepta doar cookie-urile necesare)"
          title="Inchide (accepta doar cookie-urile necesare)"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/82">
        Folosim cookie-uri necesare pentru functionarea corecta a site-ului (autentificare, cos de
        cumparaturi, sesiune). Nu utilizam cookie-uri de tracking sau reclame terta parte fara
        acordul tau.{" "}
        <Link
          href={complianceLinks.privacy}
          className="underline underline-offset-2 hover:text-cinstit-brown"
        >
          Politica de confidentialitate
        </Link>
        .
      </p>

      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => save("accepted")}
          className="flex-1 rounded-full bg-cinstit-brown px-4 py-2.5 text-sm font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
        >
          Accept toate
        </button>
        <button
          type="button"
          onClick={() => save("necessary")}
          className="flex-1 rounded-full border border-cinstit-brown/15 bg-cinstit-secondary/70 px-4 py-2.5 text-sm font-semibold text-cinstit-browndeschis/84 transition hover:bg-cinstit-secondary"
        >
          Doar necesare
        </button>
      </div>
    </div>
  );
}
