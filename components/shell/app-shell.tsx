"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { BrandLockup } from "@/components/ui/brand-mark";
import { ChevronDownIcon, CloseIcon, LogoutIcon, MenuIcon } from "@/components/ui/icons";
import { apiPost } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import type { Panel } from "@/lib/permissions";
import { setUiPref, UI_PREFS } from "@/lib/ui-prefs";
import { useUiPref } from "@/lib/ui-prefs-client";
import { cn } from "@/lib/utils";
import { HeaderClock } from "./header-clock";
import { isNavFolder, NAV, type NavEntry, type NavItem } from "./nav";
import { ThemeToggle } from "./theme-toggle";

type ShellProps = {
  panel: Panel;
  title: string;
  /** Menu hrefs the user may open (filtered on the server). */
  allowedHrefs: string[];
  user: { fullName: string; roleName: string };
  /** Other panels the user can switch to. */
  otherPanels: { href: string; title: string }[];
  children: ReactNode;
};

export function AppShell({ panel, title, allowedHrefs, user, otherPanels, children }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const collapsed = useUiPref(UI_PREFS.sidebar) === "collapsed";
  // Hamburger: drawer on phones/tablets, show/hide the sidebar on desktop (remembered).
  const toggleMenu = () => {
    if (window.matchMedia("(min-width: 64rem)").matches)
      setUiPref(UI_PREFS.sidebar, collapsed ? "open" : "collapsed");
    else setOpen(true);
  };
  const allowed = new Set(allowedHrefs);
  // Keep groups that are not built yet (no items); hide groups whose items the user may not open.
  // A parent the user may not open still lets its allowed sub-pages through, one level up.
  // A sub-heading is kept only while at least one of its pages is allowed.
  const visible = (items: NavEntry[]): NavEntry[] =>
    items.flatMap((e): NavEntry[] => {
      const children = (e.children ?? []).filter((c) => allowed.has(c.href));
      if (isNavFolder(e)) return children.length ? [{ ...e, children }] : [];
      return allowed.has(e.href) ? [{ ...e, children }] : children;
    });
  const sections = NAV[panel]
    .map((s) => ({ ...s, items: visible(s.items), planned: s.items.length === 0 }))
    .filter((s) => s.planned || s.items.length > 0);
  const hrefsOf = (items: NavEntry[]) =>
    items.flatMap((e) => [...(isNavFolder(e) ? [] : [e.href]), ...(e.children ?? []).map((c) => c.href)]);
  const root = `/${panel}`;
  const matches = (href: string) =>
    href === root ? pathname === root : pathname === href || pathname.startsWith(`${href}/`);
  // Only the most specific match is active (e.g. /admin/learning/courses, not also /admin/learning).
  const activeHref = sections
    .flatMap((s) => hrefsOf(s.items))
    .filter(matches)
    .sort((a, b) => b.length - a.length)[0];
  const isActive = (href: string) => href === activeHref;

  const logout = async () => {
    setLeaving(true);
    try {
      await apiPost("/api/auth/logout");
      router.push("/auth/login");
      router.refresh();
    } catch (e) {
      notify.error(e);
      setLeaving(false);
    }
  };

  const link = ({ href, label, icon: Icon }: NavItem) => (
    <Link
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      aria-current={isActive(href) ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
        isActive(href) ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-muted",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {label}
    </Link>
  );

  // An item with sub-pages: the page (or a label-only sub-heading), then its sub-pages indented
  // on a guide line.
  const entry = (e: NavEntry) => {
    if (!e.children?.length) return isNavFolder(e) ? null : link(e);
    const Icon = e.icon;
    return (
      <div key={isNavFolder(e) ? e.label : e.href} className="flex flex-col gap-1">
        {isNavFolder(e) ? (
          <p className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-muted-foreground">
            <Icon className="size-4 shrink-0" aria-hidden />
            {e.label}
          </p>
        ) : (
          link(e)
        )}
        <div className="ms-5 flex flex-col gap-1 border-s border-border ps-2">{e.children.map(link)}</div>
      </div>
    );
  };

  const sidebar = (
    <nav aria-label="منوی اصلی" className="flex flex-col gap-1 p-3">
      {sections.map(({ key, title: groupTitle, icon: GroupIcon, items }) =>
        !groupTitle ? (
          <div key={key} className="flex flex-col gap-1">
            {items.map(entry)}
          </div>
        ) : (
          // Collapsed by default; only the group holding the current page starts open.
          <details key={key} open={hrefsOf(items).some(isActive)} className="group/section mt-2">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-muted-foreground select-none hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
              {GroupIcon && <GroupIcon className="size-4 shrink-0" aria-hidden />}
              <span className="flex-1">{groupTitle}</span>
              <ChevronDownIcon
                className="size-4 shrink-0 transition-transform group-open/section:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="mt-1 flex flex-col gap-1 ps-3">
              {items.length > 0 ? (
                items.map(entry)
              ) : (
                <p className="px-3 py-1.5 text-xs text-muted-foreground/70">به‌زودی</p>
              )}
            </div>
          </details>
        ),
      )}
      {otherPanels.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <p className="px-3 pb-1 text-xs text-muted-foreground">رفتن به</p>
          {otherPanels.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="block rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-surface-muted"
            >
              {p.title}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="app-sidebar no-print hidden w-64 shrink-0 border-e border-border bg-surface lg:block">
        <div className="sticky top-0 max-h-screen overflow-y-auto">
          <Brand title={title} />
          {sidebar}
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="منو">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72 overflow-y-auto bg-surface shadow-xl">
            <div className="flex items-center justify-between pe-2">
              <Brand title={title} />
              <Button variant="ghost" size="icon" aria-label="بستن منو" onClick={() => setOpen(false)}>
                <CloseIcon />
              </Button>
            </div>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur">
          <Button
            variant="ghost"
            size="icon"
            aria-label="منو"
            title="منو"
            aria-expanded={open || !collapsed}
            data-testid="menu-toggle"
            onClick={toggleMenu}
          >
            <MenuIcon />
          </Button>
          {/* Product name in the header when the sidebar (which shows it) is not visible. */}
          <Link href="/" className={cn("min-w-0", !collapsed && "lg:hidden")}>
            <BrandLockup nameClassName="hidden truncate text-sm sm:block" />
          </Link>
          <div className="ms-auto flex items-center gap-2 sm:gap-3">
            <HeaderClock />
            <ThemeToggle />
            <div className="hidden text-end sm:block">
              <p className="text-sm font-medium" data-testid="current-user">
                {user.fullName}
              </p>
              <p className="text-xs text-muted-foreground">{user.roleName}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={<LogoutIcon />}
              loading={leaving}
              onClick={logout}
              aria-label="خروج"
            >
              <span className="hidden sm:inline">خروج</span>
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}

function Brand({ title }: { title: string }) {
  return (
    <Link href="/" className="flex flex-col gap-1 px-4 py-4">
      <BrandLockup nameClassName="text-sm" />
      <span className="ps-11 text-xs text-muted-foreground">{title}</span>
    </Link>
  );
}
