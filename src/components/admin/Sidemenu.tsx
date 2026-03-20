"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Menu, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/components/admin/SidemenuContext";
import {
  adminNavItems,
  adminPrimaryAction,
  isAdminNavItemActive,
} from "@/components/admin/admin-navigation";
import {
  adminFloatingSurfaceClass,
} from "@/components/admin/admin-theme";

type SidemenuProps = {
  mobile?: boolean;
};

function AccountBadge({
  expanded,
  name,
  email,
}: {
  expanded: boolean;
  name: string | null;
  email: string | null;
}) {
  const primary = (name?.trim() || email?.trim() || "Admin").trim();
  const secondary = name?.trim() && email?.trim() ? email.trim() : "Cont conectat";
  const initial = primary.charAt(0).toUpperCase();

  return (
    <div
      title={!expanded ? primary : undefined}
      className={cn(
        "rounded-[1.2rem] border border-cinstit-brown/12 bg-white/92",
        expanded
          ? "flex items-center gap-3 px-3.5 py-3"
          : "flex justify-center px-0 py-3",
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cinstit-brown/10 bg-[#f8f1dc] text-cinstit-brown">
        {expanded ? (
          <UserRound className="h-4.5 w-4.5" strokeWidth={2.1} />
        ) : (
          <span className="text-sm font-bold">{initial}</span>
        )}
      </span>
      <span
        className={cn(
          "min-w-0 overflow-hidden transition-all duration-200",
          expanded ? "w-auto opacity-100" : "w-0 opacity-0",
        )}
      >
        <span className="block truncate text-sm font-semibold text-cinstit-brown">
          {primary}
        </span>
        <span className="block truncate text-xs text-cinstit-browndeschis/68">
          {secondary}
        </span>
      </span>
    </div>
  );
}

function SecondaryNavLink({
  href,
  label,
  icon: Icon,
  expanded,
  onClick,
}: {
  href: string;
  label: string;
  icon: typeof adminPrimaryAction.icon;
  expanded: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={label}
      title={!expanded ? label : undefined}
      className={cn(
        "group flex items-center rounded-[1.2rem] border border-transparent bg-white/42 transition-all duration-200 hover:border-cinstit-brown/10 hover:bg-white/82",
        expanded ? "justify-start gap-3 px-3.5 py-3" : "justify-center px-0 py-3",
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cinstit-brown/8 bg-white/70 text-cinstit-brown/88 transition-colors">
        <Icon className="h-4.5 w-4.5" strokeWidth={2.2} />
      </span>
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap text-sm font-semibold tracking-[0.01em] text-cinstit-browndeschis transition-all duration-200",
          expanded ? "w-auto opacity-100" : "w-0 opacity-0",
        )}
      >
        {label}
      </span>
    </Link>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  expanded,
  onClick,
  accent = false,
}: {
  href: string;
  label: string;
  icon: typeof adminNavItems[number]["icon"];
  active: boolean;
  expanded: boolean;
  onClick?: () => void;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={label}
      title={!expanded ? label : undefined}
      className={cn(
        "group flex items-center rounded-[1.2rem] border transition-all duration-200",
        expanded ? "justify-start gap-3 px-3.5 py-3" : "justify-center px-0 py-3",
        active
          ? "border-cinstit-main/40 bg-cinstit-main/70 text-cinstit-brown"
          : accent
            ? "border-cinstit-brown/12 bg-white text-cinstit-brown hover:border-cinstit-main/35 hover:bg-cinstit-main/22"
            : "border-transparent bg-white/42 text-cinstit-browndeschis hover:border-cinstit-brown/10 hover:bg-white/82",
      )}
    >
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors",
          active
            ? "border-cinstit-brown/12 bg-white/72 text-cinstit-brown"
            : accent
              ? "border-cinstit-main/30 bg-cinstit-main/16 text-cinstit-brown"
              : "border-cinstit-brown/8 bg-white/70 text-cinstit-brown/88",
        )}
      >
        <Icon className="h-4.5 w-4.5" strokeWidth={2.2} />
      </span>
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap text-sm font-semibold tracking-[0.01em] transition-all duration-200",
          expanded ? "w-auto opacity-100" : "w-0 opacity-0",
        )}
      >
        {label}
      </span>
    </Link>
  );
}

const Sidemenu = ({ mobile = false }: SidemenuProps) => {
  const pathname = usePathname();
  const {
    isDesktopExpanded,
    toggleDesktopExpanded,
    isMobileNavOpen,
    closeMobileNav,
    toggleMobileNav,
    adminUser,
  } = useSidemenu();

  const expanded = mobile ? true : isDesktopExpanded;

  if (mobile) {
    return (
      <>
        <div
          className={cn(
            "fixed inset-0 z-40 bg-[rgba(34,16,3,0.38)] backdrop-blur-[3px] transition-opacity md:hidden",
            isMobileNavOpen ? "opacity-100" : "pointer-events-none opacity-0",
          )}
          onClick={closeMobileNav}
        />

        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-[min(18rem,calc(100vw-1.5rem))] flex-col overflow-hidden border-r border-cinstit-brown/10 bg-[#f6efdd]/98 px-3 py-4 backdrop-blur-md transition-transform duration-300 md:hidden",
            isMobileNavOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pr-1">
            <div className="px-2">
              <button
                type="button"
                onClick={toggleMobileNav}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-[1.2rem] border border-transparent bg-white/42 px-3.5 py-3 text-cinstit-browndeschis transition-all duration-200 hover:border-cinstit-brown/10 hover:bg-white/82",
                )}
                aria-label="Comuta navigarea"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cinstit-brown/8 bg-white/70 text-cinstit-brown/88 transition-colors">
                  <Menu className="h-4.5 w-4.5" />
                </span>
                <span className="text-sm font-semibold tracking-[0.01em] text-cinstit-browndeschis">
                  Meniu
                </span>
              </button>
            </div>

            <nav className="mt-1 flex flex-col gap-1.5 px-2">
              {adminNavItems.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  active={isAdminNavItemActive(pathname, item)}
                  expanded={expanded}
                  onClick={closeMobileNav}
                />
              ))}
            </nav>

            <div className="mt-auto space-y-3 px-2 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1">
              <AccountBadge
                expanded
                name={adminUser?.name ?? null}
                email={adminUser?.email ?? null}
              />
              <SecondaryNavLink
                href="/"
                label="Inapoi la site"
                icon={ArrowLeft}
                expanded
                onClick={closeMobileNav}
              />
            </div>
          </div>
        </aside>
      </>
    );
  }

  return (
    <aside
      className={cn(
        adminFloatingSurfaceClass,
        "hidden h-[calc(100vh-2rem)] flex-col gap-5 rounded-[2rem] bg-[#f6efdd]/88 p-3 md:flex",
        "transition-[width,padding] duration-300 ease-out",
        expanded ? "w-[16rem]" : "w-[5.75rem] px-2.5",
      )}
    >
      <div
        className={cn(
          "w-full",
          expanded ? "px-2" : "px-0",
        )}
      >
        <button
          type="button"
          onClick={toggleDesktopExpanded}
          className={cn(
            "group flex items-center rounded-[1.2rem] border transition-all duration-200",
            expanded
              ? "w-full justify-start gap-3 border-transparent bg-white/42 px-3.5 py-3 text-cinstit-browndeschis hover:border-cinstit-brown/10 hover:bg-white/82"
              : cn(
                  "h-16 w-full justify-center border-transparent bg-white/42 px-0 py-0 text-cinstit-brown hover:border-cinstit-brown/10 hover:bg-white/82",
                ),
          )}
          aria-label={expanded ? "Restrange meniul" : "Extinde meniul"}
          aria-pressed={expanded}
        >
          {expanded ? (
            <>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cinstit-brown/8 bg-white/70 text-cinstit-brown/88 transition-colors">
                <Menu className="h-4.5 w-4.5" />
              </span>
              <span className="overflow-hidden whitespace-nowrap text-sm font-semibold tracking-[0.01em] text-cinstit-browndeschis transition-all duration-200">
                Meniu
              </span>
            </>
          ) : (
            <Menu className="h-4.5 w-4.5" />
          )}
        </button>
      </div>

      <div className={cn("flex flex-1 items-center", !expanded && "w-full")}>
        <nav className="flex w-full flex-col gap-1.5">
          {adminNavItems.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              active={isAdminNavItemActive(pathname, item)}
              expanded={expanded}
            />
          ))}
        </nav>
      </div>

      <div
        className={cn(
          "mt-auto space-y-3",
          expanded ? "px-2" : "",
          !expanded && "w-full px-0",
        )}
      >
        <AccountBadge
          expanded={expanded}
          name={adminUser?.name ?? null}
          email={adminUser?.email ?? null}
        />
        <SecondaryNavLink
          href="/"
          label="Inapoi la site"
          icon={ArrowLeft}
          expanded={expanded}
        />
      </div>
    </aside>
  );
};

export default Sidemenu;
