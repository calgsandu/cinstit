"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { adminFloatingSurfaceClass } from "@/components/admin/admin-theme";

type AccessibleDialogProps = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  closeLabel?: string;
  panelClassName?: string;
  titleClassName?: string;
  headerClassName?: string;
  // „sheet" = foaie lipita de baza ecranului pe telefon, centrata de la sm.
  variant?: "center" | "sheet";
};

const focusableSelector =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AccessibleDialog({
  title,
  onClose,
  children,
  closeLabel = "Închide dialogul",
  panelClassName,
  titleClassName,
  headerClassName,
  variant = "center",
}: AccessibleDialogProps) {
  const isSheet = variant === "sheet";
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const portalTarget =
    typeof window === "undefined" ? null : document.body;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!portalTarget) return;

    previousFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const panel = panelRef.current;
    if (!panel) return;

    const focusFirstElement = () => {
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(focusableSelector),
      );
      const first = focusables[0];
      if (first) {
        first.focus();
        return;
      }
      panel.focus();
    };

    const raf = requestAnimationFrame(focusFirstElement);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(focusableSelector),
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      const previousFocused = previousFocusedRef.current;
      if (previousFocused && previousFocused.isConnected) {
        previousFocused.focus();
      }
    };
  }, [portalTarget]);

  if (!portalTarget) return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50 flex justify-center bg-[rgba(27,11,1,0.4)] backdrop-blur-[3px]",
        isSheet ? "items-end sm:items-center sm:p-4" : "items-center p-4",
      )}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          adminFloatingSurfaceClass,
          "w-full max-w-lg overflow-y-auto bg-[#f8f2e4] focus:outline-none",
          isSheet
            ? "max-h-[92dvh] rounded-t-[1.75rem] sm:max-h-[90vh] sm:rounded-[1.9rem]"
            : "max-h-[90vh] rounded-[1.9rem]",
          panelClassName,
        )}
      >
        <div
          className={cn(
            "sticky top-0 z-10 flex items-center justify-between rounded-t-[inherit] border-b border-cinstit-brown/10 bg-[#f8f2e4]/96 px-6 py-4 backdrop-blur-sm",
            headerClassName,
          )}
        >
          <h2 id={titleId} className={cn("text-xl text-cinstit-brown", titleClassName)}>
            {title}
          </h2>
          <button
            type="button"
            aria-label={closeLabel}
            className="rounded-full border border-cinstit-brown/10 bg-white p-2 text-cinstit-brown transition-colors hover:bg-cinstit-highlight/24"
            onClick={onClose}
          >
            <X className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    portalTarget,
  );
}
