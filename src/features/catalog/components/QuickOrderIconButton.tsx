"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import QuickOrderDialog from "@/features/catalog/components/QuickOrderDialog";
import SmartTooltip from "@/components/site/SmartTooltip";

type QuickOrderIconButtonProps = {
  variantId: number;
  title: string;
  price: number;
  image: string;
  /** Dimensiunile cercului; difera intre card si galeria de pe pagina de produs. */
  sizeClassName?: string;
  iconClassName?: string;
  className?: string;
};

// Comanda instant apare in doua locuri cu aceeasi stare (dialog + tooltip care
// trebuie suprimat dupa click), asa ca sta intr-o singura componenta.
export default function QuickOrderIconButton({
  variantId,
  title,
  price,
  image,
  sizeClassName = "h-8 w-8 sm:h-10 sm:w-10",
  iconClassName = "h-[0.95rem] w-[0.95rem] sm:h-[1.05rem] sm:w-[1.05rem]",
  className = "",
}: QuickOrderIconButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [suppressTooltip, setSuppressTooltip] = useState(false);

  return (
    // Fara `relative` hardcodat: Tailwind emite `.relative` dupa `.absolute`,
    // deci ar fi invins pozitionarea trimisa de parinte prin className.
    // SmartTooltip e portalat si se ancoreaza dupa rect, nu are nevoie de el.
    <div className={`group/quick ${className}`}>
      <button
        type="button"
        onClick={() => {
          setSuppressTooltip(true);
          setIsOpen(true);
        }}
        onPointerLeave={() => setSuppressTooltip(false)}
        onBlur={() => {
          if (!isOpen) setSuppressTooltip(false);
        }}
        className={`flex items-center justify-center rounded-full border border-cinstit-brown/10 bg-cinstit-main/22 text-cinstit-brown/80 transition-colors hover:bg-cinstit-main/40 hover:text-cinstit-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 ${sizeClassName}`}
        aria-label="Comandă instant"
      >
        <Zap className={iconClassName} />
      </button>
      {!isOpen && !suppressTooltip ? (
        <SmartTooltip>Comandă instant</SmartTooltip>
      ) : null}

      {isOpen ? (
        <QuickOrderDialog
          open={isOpen}
          onClose={() => {
            setIsOpen(false);
            setSuppressTooltip(true);
          }}
          product={{ variantId, title, price, image }}
        />
      ) : null}
    </div>
  );
}
