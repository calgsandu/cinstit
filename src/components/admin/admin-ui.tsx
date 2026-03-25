"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { adminFloatingSurfaceClass } from "@/components/admin/admin-theme";

export const adminTitleClass = cn(
  "text-3xl leading-none text-cinstit-brown md:text-4xl",
  "font-anton",
);
export const adminSubtitleClass =
  "mt-2 max-w-[62ch] text-sm font-medium leading-6 text-cinstit-browndeschis/78 md:text-base";

export const adminButtonBaseClass =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60";
export const adminPrimaryButtonClass = cn(
  adminButtonBaseClass,
  "border border-cinstit-brown bg-cinstit-brown text-cinstit-secondary hover:-translate-y-0.5 hover:bg-cinstit-browndeschis",
);
export const adminSecondaryButtonClass = cn(
  adminButtonBaseClass,
  "border border-cinstit-brown/14 bg-white text-cinstit-brown hover:-translate-y-0.5 hover:border-cinstit-main/40 hover:bg-cinstit-highlight/28",
);
export const adminGhostButtonClass = cn(
  "inline-flex items-center justify-center rounded-full border border-cinstit-brown/12 bg-white/90 px-4 py-2 text-xs font-semibold text-cinstit-brown transition-all",
  "hover:-translate-y-0.5 hover:border-cinstit-main/40 hover:bg-cinstit-highlight/26 disabled:cursor-not-allowed disabled:opacity-60",
);

export const adminFieldLabelClass =
  "text-sm font-semibold text-cinstit-brown/88";
export const adminInputClass =
  "mt-1 w-full rounded-[1.15rem] border border-cinstit-brown/12 bg-white px-4 py-3 text-cinstit-brown placeholder:text-cinstit-browndeschis/48 transition-all focus:border-cinstit-main/60 focus:outline-none focus:ring-4 focus:ring-cinstit-main/14";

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
        adminFloatingSurfaceClass,
        "mb-8 flex flex-col gap-5 rounded-[1.7rem] px-5 py-5 md:flex-row md:items-center md:justify-between md:px-6",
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
  error?: string | null;
  hint?: ReactNode;
  counter?: ReactNode;
};

export function AdminFormField({
  label,
  htmlFor,
  required = false,
  children,
  className,
  error,
  hint,
  counter,
}: AdminFormFieldProps) {
  return (
    <div className={cn("block", className)}>
      <label htmlFor={htmlFor} className={adminFieldLabelClass}>
        {label}
        {required ? " *" : ""}
      </label>
      {children}
      {(hint || counter) && (
        <div className="mt-2 flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0 text-cinstit-browndeschis/68">{hint}</div>
          {counter ? (
            <div className="shrink-0 font-medium text-cinstit-browndeschis/68">
              {counter}
            </div>
          ) : null}
        </div>
      )}
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
