"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { adminGhostButtonClass } from "@/components/admin/admin-ui";

type CopyValueButtonProps = {
  value: string;
  idleLabel: string;
  copiedLabel?: string;
  className?: string;
};

export function CopyValueButton({
  value,
  idleLabel,
  copiedLabel = "Copiat",
  className,
}: CopyValueButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;

    const timeout = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch (error) {
      console.error("Clipboard copy failed", error);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(adminGhostButtonClass, className)}
    >
      {copied ? (
        <Check className="h-4 w-4" strokeWidth={2.5} />
      ) : (
        <Copy className="h-4 w-4" strokeWidth={2.5} />
      )}
      {copied ? copiedLabel : idleLabel}
    </button>
  );
}
