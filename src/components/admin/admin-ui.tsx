"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const adminTitleClass = cn("text-3xl text-cinstit-brown", "font-anton");
export const adminSubtitleClass = "text-sm md:text-base font-medium text-cinstit-brown/70";

export const adminButtonBaseClass =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60";
export const adminPrimaryButtonClass = cn(
  adminButtonBaseClass,
  "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis",
);
export const adminSecondaryButtonClass = cn(
  adminButtonBaseClass,
  "border border-cinstit-brown bg-cinstit-secondary text-cinstit-brown hover:bg-cinstit-highlight",
);
export const adminGhostButtonClass = cn(
  "inline-flex items-center justify-center rounded-full border border-cinstit-brown/30 px-4 py-2 text-xs font-semibold text-cinstit-brown transition-colors",
  "hover:bg-cinstit-highlight disabled:cursor-not-allowed disabled:opacity-60",
);

export const adminFieldLabelClass = "text-sm font-medium text-cinstit-brown";
export const adminInputClass =
  "mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors";

type AdminPageHeaderProps = {
  title: string;
  description: string;
  actions?: ReactNode;
  className?: string;
  titleClassName?: string;
};

export function AdminPageHeader({
  title,
  description,
  actions,
  className,
  titleClassName,
}: AdminPageHeaderProps) {
  return (
    <header
      className={cn(
        "mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between",
        className,
      )}
    >
      <div>
        <h1 className={cn(adminTitleClass, titleClassName)}>{title}</h1>
        <p className={adminSubtitleClass}>{description}</p>
      </div>
      {actions ? <div className="flex flex-col gap-2 sm:flex-row">{actions}</div> : null}
    </header>
  );
}

type AdminFormFieldProps = {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
};

export function AdminFormField({
  label,
  htmlFor,
  required = false,
  children,
  className,
}: AdminFormFieldProps) {
  return (
    <div className={cn("block", className)}>
      <label htmlFor={htmlFor} className={adminFieldLabelClass}>
        {label}
        {required ? " *" : ""}
      </label>
      {children}
    </div>
  );
}
