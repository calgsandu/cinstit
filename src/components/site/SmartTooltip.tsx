"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

type SmartTooltipProps = {
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
};

export default function SmartTooltip({
  children,
  side = "bottom",
  className = "",
}: SmartTooltipProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const suppressUntilLeaveRef = useRef(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [visible, setVisible] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useLayoutEffect(() => {
    if (!mounted) return;
    const edgePadding = 8;
    const gap = 8;

    const updatePosition = () => {
      const element = ref.current;
      const trigger = anchorRef.current?.parentElement;
      if (!element || !trigger) return;

      const triggerRect = trigger.getBoundingClientRect();
      const tooltipRect = element.getBoundingClientRect();
      const desiredLeft =
        triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
      const maxLeft = Math.max(
        edgePadding,
        window.innerWidth - tooltipRect.width - edgePadding,
      );
      const left = Math.min(
        Math.max(desiredLeft, edgePadding),
        maxLeft,
      );
      const top =
        side === "top"
          ? Math.max(triggerRect.top - tooltipRect.height - gap, edgePadding)
          : triggerRect.bottom + gap;

      setPosition({ left, top });
    };

    const parentElement = anchorRef.current?.parentElement;
    const show = () => {
      if (suppressUntilLeaveRef.current) return;
      updatePosition();
      setVisible(true);
    };
    const hide = () => {
      suppressUntilLeaveRef.current = false;
      setVisible(false);
    };
    const hideAfterAction = () => {
      suppressUntilLeaveRef.current = true;
      setVisible(false);
    };

    const frameId = window.requestAnimationFrame(updatePosition);
    parentElement?.addEventListener("pointerenter", show);
    parentElement?.addEventListener("focusin", show);
    parentElement?.addEventListener("pointerleave", hide);
    parentElement?.addEventListener("focusout", hide);
    parentElement?.addEventListener("pointerdown", hideAfterAction);
    parentElement?.addEventListener("click", hideAfterAction);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.cancelAnimationFrame(frameId);
      parentElement?.removeEventListener("pointerenter", show);
      parentElement?.removeEventListener("focusin", show);
      parentElement?.removeEventListener("pointerleave", hide);
      parentElement?.removeEventListener("focusout", hide);
      parentElement?.removeEventListener("pointerdown", hideAfterAction);
      parentElement?.removeEventListener("click", hideAfterAction);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [mounted, side]);

  const tooltip = (
    <span
      ref={ref}
      className={`pointer-events-none fixed z-[80] whitespace-nowrap rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 ${visible ? "opacity-100" : "opacity-0"} ${className}`}
      style={{ left: position.left, top: position.top }}
    >
      {children}
    </span>
  );

  return (
    <>
      <span ref={anchorRef} className="sr-only" aria-hidden="true" />
      {mounted ? createPortal(tooltip, document.body) : null}
    </>
  );
}
