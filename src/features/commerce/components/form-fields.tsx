import type { InputHTMLAttributes } from "react";

// Campurile comune pentru comanda instant si checkout, ca cele doua
// formulare sa arate si sa se comporte la fel.

export const formatLei = (value: number | string | null | undefined) =>
  `${Number(value ?? 0).toLocaleString("ro-RO", { maximumFractionDigits: 2 })} lei`;

export const legalLinkClass = "font-semibold text-cinstit-brown underline underline-offset-2";

// text-base: sub 16px Safari pe iPhone face zoom pe camp la focus.
export const inputClass = (invalid: boolean) =>
  `w-full rounded-xl border bg-white/80 px-4 py-3 text-base text-cinstit-brown outline-none transition placeholder:text-cinstit-browndeschis/60 focus:border-cinstit-brown/40 focus:ring-2 focus:ring-cinstit-brown/15 ${
    invalid ? "border-cinstit-red/60" : "border-cinstit-brown/12"
  }`;

export const choiceClass = (selected: boolean, extra: string) =>
  `inline-flex items-center justify-center rounded-full border font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 ${extra} ${
    selected
      ? "border-cinstit-brown bg-cinstit-highlight/55 text-cinstit-brown"
      : "border-cinstit-brown/12 bg-white/70 text-cinstit-brown hover:border-cinstit-brown/30"
  }`;

export function TextField({
  id,
  label,
  value,
  onChange,
  error,
  className,
  ...inputProps
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  className?: string;
} & Pick<InputHTMLAttributes<HTMLInputElement>, "type" | "autoComplete" | "placeholder">) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-cinstit-brown">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass(Boolean(error))}
        {...inputProps}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-cinstit-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}
