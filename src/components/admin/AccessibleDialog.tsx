"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type AccessibleDialogProps = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  closeLabel?: string;
  panelClassName?: string;
  titleClassName?: string;
  headerClassName?: string;
};

const focusableSelector =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AccessibleDialog({
  title,
  onClose,
  children,
  closeLabel = "Inchide dialogul",
  panelClassName,
  titleClassName,
  headerClassName,
}: AccessibleDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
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
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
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
          "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border-2 border-cinstit-brown bg-cinstit-secondary shadow-xl focus:outline-none",
          panelClassName,
        )}
      >
        <div
          className={cn(
            "sticky top-0 flex items-center justify-between rounded-t-3xl border-b-2 border-cinstit-brown/20 bg-cinstit-secondary px-6 py-4",
            headerClassName,
          )}
        >
          <h2 id={titleId} className={cn("text-xl text-cinstit-brown", titleClassName)}>
            {title}
          </h2>
          <button
            type="button"
            aria-label={closeLabel}
            className="rounded-full p-2 text-cinstit-brown transition-colors hover:bg-cinstit-brown/10"
            onClick={onClose}
          >
            <X className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
