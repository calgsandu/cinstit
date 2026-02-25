"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type AdminDropdownOption = {
  value: string;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
};

type AdminDropdownProps = {
  id?: string;
  value: string;
  options: AdminDropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
};

const getNextEnabledIndex = (
  options: AdminDropdownOption[],
  startIndex: number,
  direction: 1 | -1,
) => {
  if (options.length === 0) return -1;
  let currentIndex = startIndex;
  for (let i = 0; i < options.length; i += 1) {
    currentIndex = (currentIndex + direction + options.length) % options.length;
    if (!options[currentIndex].disabled) return currentIndex;
  }
  return -1;
};

export function AdminDropdown({
  id,
  value,
  options,
  onChange,
  placeholder = "Selecteaza...",
  disabled = false,
  ariaLabel,
  className,
  buttonClassName,
  menuClassName,
}: AdminDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const generatedId = useId();
  const controlId = id ?? `admin-dropdown-${generatedId}`;
  const listboxId = `${controlId}-listbox`;
  const getInitialActiveIndex = () => {
    const selectedIndex = options.findIndex((option) => option.value === value);
    if (selectedIndex >= 0 && !options[selectedIndex]?.disabled) {
      return selectedIndex;
    }
    return getNextEnabledIndex(options, -1, 1);
  };

  const closeMenu = () => {
    setOpen(false);
    setActiveIndex(-1);
  };
  const openMenu = () => {
    if (disabled) return;
    setActiveIndex(getInitialActiveIndex());
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const selected = options.find((option) => option.value === value);
  const flatOptions = useMemo(() => options, [options]);
  const groups = options.reduce<Array<{ name?: string; items: AdminDropdownOption[] }>>(
    (acc, option) => {
      const groupName = option.group?.trim() || undefined;
      const existing = acc.find((entry) => entry.name === groupName);
      if (existing) {
        existing.items.push(option);
      } else {
        acc.push({ name: groupName, items: [option] });
      }
      return acc;
    },
    [],
  );
  const activeOptionId = activeIndex >= 0 ? `${controlId}-option-${activeIndex}` : undefined;

  const selectOptionAtIndex = (index: number) => {
    const option = flatOptions[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    closeMenu();
  };

  const moveActive = (direction: 1 | -1) => {
    const nextIndex = getNextEnabledIndex(flatOptions, activeIndex, direction);
    if (nextIndex >= 0) setActiveIndex(nextIndex);
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        id={controlId}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        aria-expanded={open}
        aria-disabled={disabled}
        aria-activedescendant={open ? activeOptionId : undefined}
        disabled={disabled}
        onClick={() => {
          if (open) closeMenu();
          else openMenu();
        }}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open) {
              openMenu();
              return;
            }
            moveActive(1);
            return;
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) {
              openMenu();
              return;
            }
            moveActive(-1);
            return;
          }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!open) {
              openMenu();
              return;
            }
            if (activeIndex >= 0) selectOptionAtIndex(activeIndex);
            return;
          }
          if (event.key === "Escape") {
            if (open) {
              event.preventDefault();
              closeMenu();
            }
            return;
          }
          if (event.key === "Tab" && open) {
            closeMenu();
          }
        }}
        className={cn(
          "w-full flex items-center justify-between px-4 py-3 border-2 rounded-xl font-medium transition-colors",
          disabled
            ? "border-cinstit-brown/10 bg-gray-100 text-gray-400 cursor-not-allowed"
            : "border-cinstit-brown/30 bg-cinstit-secondary text-cinstit-brown hover:border-cinstit-brown/50",
          buttonClassName,
        )}
      >
        <span className="truncate text-left">
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          className={cn(
            "w-5 h-5 stroke-[3px] shrink-0 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={controlId}
          className={cn(
            "absolute z-30 w-full mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg max-h-64 overflow-y-auto",
            menuClassName,
          )}
        >
          {(() => {
            let optionIndex = -1;
            return groups.map((group, groupIndex) => (
              <div key={group.name ?? `group-${groupIndex}`}>
                {group.name ? (
                  <p className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-wide font-bold text-cinstit-brown/60">
                    {group.name}
                  </p>
                ) : null}
                {group.items.map((option) => {
                  optionIndex += 1;
                  const currentIndex = optionIndex;
                  const isSelected = option.value === value;
                  const isActive = currentIndex === activeIndex;
                  return (
                    <button
                      id={`${controlId}-option-${currentIndex}`}
                      ref={(node) => {
                        optionRefs.current[currentIndex] = node;
                      }}
                      role="option"
                      aria-selected={isSelected}
                      key={`${group.name ?? "default"}:${option.value || "__empty"}`}
                      type="button"
                      disabled={option.disabled}
                      onMouseEnter={() => setActiveIndex(currentIndex)}
                      onClick={() => {
                        if (option.disabled) return;
                        onChange(option.value);
                        closeMenu();
                      }}
                      className={cn(
                        "w-full px-4 py-2.5 text-left transition-colors font-medium text-cinstit-brown",
                        isSelected ? "bg-cinstit-main" : "hover:bg-cinstit-highlight",
                        isActive && !isSelected && "bg-cinstit-highlight/70",
                        option.disabled && "opacity-50 cursor-not-allowed hover:bg-transparent",
                      )}
                    >
                      <span className="block">{option.label}</span>
                      {option.description ? (
                        <span className="block text-xs text-cinstit-brown/60">
                          {option.description}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ));
          })()}
        </div>
      )}
    </div>
  );
}
