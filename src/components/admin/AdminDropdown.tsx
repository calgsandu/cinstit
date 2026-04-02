"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  adminFloatingSurfaceClass,
  adminInsetSurfaceClass,
} from "@/components/admin/admin-theme";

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
  searchable?: boolean;
  searchPlaceholder?: string;
};

type DropdownMenuPosition = {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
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

const normalizeSearchValue = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const buildGroups = (options: AdminDropdownOption[]) =>
  options.reduce<Array<{ name?: string; items: AdminDropdownOption[] }>>(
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
  searchable,
  searchPlaceholder = "Cauta...",
}: AdminDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [query, setQuery] = useState("");
  const [isSearchDirty, setIsSearchDirty] = useState(false);
  const [menuPosition, setMenuPosition] = useState<DropdownMenuPosition | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 640px)");
    const handler = (e: Pick<MediaQueryListEvent, "matches">) => setIsMobile(e.matches);
    mql.addEventListener("change", handler as (e: MediaQueryListEvent) => void);
    handler({ matches: mql.matches });
    return () => mql.removeEventListener("change", handler as (e: MediaQueryListEvent) => void);
  }, []);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const generatedId = useId();
  const controlId = id ?? `admin-dropdown-${generatedId}`;
  const listboxId = `${controlId}-listbox`;
  const flatOptions = useMemo(() => options, [options]);
  const isSearchEnabled = (searchable ?? true) && !disabled;
  const selected = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalizedQuery = normalizeSearchValue(query);
    if (!isSearchEnabled || !isSearchDirty || !normalizedQuery) return flatOptions;

    return flatOptions.filter((option) => {
      const haystack = normalizeSearchValue(
        [option.label, option.description, option.group].filter(Boolean).join(" "),
      );
      return haystack.includes(normalizedQuery);
    });
  }, [flatOptions, isSearchDirty, isSearchEnabled, query]);
  const groups = useMemo(() => buildGroups(filteredOptions), [filteredOptions]);

  const getInitialActiveIndex = (targetOptions: AdminDropdownOption[]) => {
    if (targetOptions.length === 0) return -1;
    const nextSelectedIndex = targetOptions.findIndex((option) => option.value === value);
    if (nextSelectedIndex >= 0 && !targetOptions[nextSelectedIndex]?.disabled) {
      return nextSelectedIndex;
    }
    return getNextEnabledIndex(targetOptions, -1, 1);
  };

  const closeMenu = () => {
    setOpen(false);
    setActiveIndex(-1);
    setQuery("");
    setIsSearchDirty(false);
  };
  const openMenu = () => {
    if (disabled) return;
    if (isSearchEnabled) {
      setQuery(selected?.label ?? "");
      setIsSearchDirty(false);
    } else {
      setQuery("");
    }
    setActiveIndex(getInitialActiveIndex(flatOptions));
    setOpen(true);
  };

  // Lock body scroll on mobile when dropdown is open
  useEffect(() => {
    if (!open || !isMobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open, isMobile]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        rootRef.current &&
        !rootRef.current.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const updateMenuPosition = () => {
      if (!rootRef.current) return;

      const rect = rootRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const viewportMargin = 12;
      const gap = 8;
      const preferredMinHeight = 220;
      const spaceBelow = viewportHeight - rect.bottom - viewportMargin;
      const spaceAbove = rect.top - viewportMargin;
      const shouldOpenAbove =
        spaceBelow < preferredMinHeight && spaceAbove > spaceBelow;
      const left = Math.max(viewportMargin, rect.left);
      const width = Math.min(
        rect.width,
        viewportWidth - left - viewportMargin,
      );
      const maxHeight = Math.max(
        160,
        (shouldOpenAbove ? spaceAbove : spaceBelow) - gap,
      );

      setMenuPosition({
        left,
        width,
        maxHeight,
        top: shouldOpenAbove ? undefined : rect.bottom + gap,
        bottom: shouldOpenAbove ? viewportHeight - rect.top + gap : undefined,
      });
    };

    updateMenuPosition();

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);

    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !isSearchEnabled) return;

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      if (!isSearchDirty) {
        inputRef.current?.select();
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isSearchDirty, open, isSearchEnabled]);

  const resolvedActiveIndex =
    activeIndex >= 0 && activeIndex < filteredOptions.length
      ? activeIndex
      : getInitialActiveIndex(filteredOptions);

  useEffect(() => {
    if (!open || resolvedActiveIndex < 0) return;
    optionRefs.current[resolvedActiveIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, resolvedActiveIndex]);

  const activeOptionId =
    resolvedActiveIndex >= 0 ? `${controlId}-option-${resolvedActiveIndex}` : undefined;

  const selectOptionAtIndex = (index: number) => {
    const option = filteredOptions[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    closeMenu();
    if (isSearchEnabled) {
      inputRef.current?.focus();
    } else {
      buttonRef.current?.focus();
    }
  };

  const moveActive = (direction: 1 | -1) => {
    const nextIndex = getNextEnabledIndex(filteredOptions, resolvedActiveIndex, direction);
    if (nextIndex >= 0) setActiveIndex(nextIndex);
  };

  return (
    <div ref={rootRef} className={cn("relative", open && "z-50", className)}>
      {isSearchEnabled ? (
        <div
          className={cn(
            "flex w-full items-center justify-between rounded-[1.15rem] px-4 py-3 transition-all",
            disabled
              ? "cursor-not-allowed border border-cinstit-brown/8 bg-[#f0ece0] text-cinstit-brown/34"
              : "border border-cinstit-brown/12 bg-white text-cinstit-brown hover:border-cinstit-main/45 hover:bg-[#fffdf7]",
            buttonClassName,
          )}
          onClick={() => {
            if (disabled) return;
            if (!open) openMenu();
            inputRef.current?.focus();
          }}
        >
          <input
            id={controlId}
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={ariaLabel}
            aria-haspopup="listbox"
            aria-controls={open ? listboxId : undefined}
            aria-expanded={open}
            aria-disabled={disabled}
            aria-activedescendant={open ? activeOptionId : undefined}
            disabled={disabled}
            value={open ? query : (selected?.label ?? "")}
            placeholder={open ? searchPlaceholder : placeholder}
            onFocus={() => {
              if (!open) openMenu();
            }}
            onChange={(event) => {
              if (!open) {
                setOpen(true);
                setActiveIndex(getInitialActiveIndex(flatOptions));
              }
              setQuery(event.target.value);
              setIsSearchDirty(true);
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
              if (event.key === "Enter") {
                event.preventDefault();
                if (!open) {
                  openMenu();
                  return;
                }
                if (resolvedActiveIndex >= 0) selectOptionAtIndex(resolvedActiveIndex);
                return;
              }
              if (event.key === "Escape") {
                if (open) {
                  event.preventDefault();
                  closeMenu();
                  inputRef.current?.blur();
                }
                return;
              }
              if (event.key === "Tab" && open) {
                closeMenu();
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-left font-medium text-cinstit-brown outline-none placeholder:text-cinstit-brown/42"
          />
          <ChevronDown
            className={cn(
              "w-5 h-5 stroke-[3px] shrink-0 transition-transform",
              open && "rotate-180",
            )}
          />
        </div>
      ) : (
        <button
          id={controlId}
          ref={buttonRef}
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
              if (resolvedActiveIndex >= 0) selectOptionAtIndex(resolvedActiveIndex);
              return;
            }
            if (event.key === "Escape") {
              if (open) {
                event.preventDefault();
                closeMenu();
                buttonRef.current?.focus();
              }
              return;
            }
            if (event.key === "Tab" && open) {
              closeMenu();
            }
          }}
          className={cn(
            "flex w-full items-center justify-between rounded-[1.15rem] px-4 py-3 font-medium transition-all",
            disabled
              ? "cursor-not-allowed border border-cinstit-brown/8 bg-[#f0ece0] text-cinstit-brown/34"
              : "border border-cinstit-brown/12 bg-white text-cinstit-brown hover:border-cinstit-main/45 hover:bg-[#fffdf7]",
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
      )}

      {open && !disabled && typeof document !== "undefined" && (isMobile || menuPosition)
        ? createPortal(
        isMobile ? (
          <>
            <div
              className="fixed inset-0 z-[99] bg-black/30"
              onClick={closeMenu}
            />
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-labelledby={controlId}
              className={cn(
                "fixed inset-x-0 top-0 z-[100] max-h-[70vh] overflow-y-auto rounded-b-[1.5rem] bg-white p-2 pt-[env(safe-area-inset-top,0.5rem)] shadow-[0_8px_30px_-12px_rgba(0,0,0,0.2)]",
                menuClassName,
              )}
            >
              <div className="mb-2 flex items-center justify-between px-3 pt-1">
                <span className="text-sm font-bold text-cinstit-brown/60">
                  {placeholder}
                </span>
                <button
                  type="button"
                  onClick={closeMenu}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cinstit-brown/60 hover:bg-cinstit-brown/8"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-6 text-sm font-medium text-cinstit-brown/60">
                  Nu exista rezultate pentru cautarea curenta.
                </div>
              ) : (
                (() => {
                  let optionIndex = -1;
                  return groups.map((group, groupIndex) => (
                    <div key={group.name ?? `group-${groupIndex}`}>
                      {group.name ? (
                        <p className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wide text-cinstit-brown/58">
                          {group.name}
                        </p>
                      ) : null}
                      {group.items.map((option) => {
                        optionIndex += 1;
                        const currentIndex = optionIndex;
                        const isSelected = option.value === value;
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
                            onClick={() => selectOptionAtIndex(currentIndex)}
                            className={cn(
                              "w-full rounded-[1rem] px-4 py-3 text-left font-medium text-cinstit-brown transition-colors",
                              isSelected
                                ? "bg-cinstit-main/72"
                                : "bg-transparent hover:bg-cinstit-highlight/38",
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
                })()
              )}
            </div>
          </>
        ) : (
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-labelledby={controlId}
            className={cn(
              adminFloatingSurfaceClass,
              "fixed z-[100] max-h-64 overflow-y-auto rounded-[1.2rem] bg-white/98 p-1.5",
              menuClassName,
            )}
            style={{
              left: menuPosition!.left,
              width: menuPosition!.width,
              maxHeight: menuPosition!.maxHeight,
              top: menuPosition!.top,
              bottom: menuPosition!.bottom,
            }}
          >
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-6 text-sm font-medium text-cinstit-brown/60">
                Nu exista rezultate pentru cautarea curenta.
              </div>
            ) : (
              (() => {
                let optionIndex = -1;
                return groups.map((group, groupIndex) => (
                  <div key={group.name ?? `group-${groupIndex}`}>
                    {group.name ? (
                      <p className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wide text-cinstit-brown/58">
                        {group.name}
                      </p>
                    ) : null}
                    {group.items.map((option) => {
                      optionIndex += 1;
                      const currentIndex = optionIndex;
                      const isSelected = option.value === value;
                      const isActive = currentIndex === resolvedActiveIndex;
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
                          onClick={() => selectOptionAtIndex(currentIndex)}
                          className={cn(
                            "w-full rounded-[1rem] px-4 py-2.5 text-left font-medium text-cinstit-brown transition-colors",
                            isSelected
                              ? "bg-cinstit-main/72"
                              : cn(adminInsetSurfaceClass, "border-transparent bg-transparent hover:bg-cinstit-highlight/38"),
                            isActive && !isSelected && "bg-cinstit-highlight/28",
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
              })()
            )}
          </div>
        ),
        document.body,
      )
        : null}
    </div>
  );
}
