"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { CloseIcon, LogoutIcon, MenuIcon } from "@/components/ui/icons";
import { apiPost } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import type { Panel } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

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
  const allowed = new Set(allowedHrefs);
  const items = NAV[panel].filter((i) => allowed.has(i.href));
  const root = `/${panel}`;
  const isActive = (href: string) =>
    href === root ? pathname === root : pathname === href || pathname.startsWith(`${href}/`);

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

  const sidebar = (
    <nav aria-label="منوی اصلی" className="flex flex-col gap-1 p-3">
      {items.map(({ href, label, icon: Icon }) => (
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
      ))}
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
      <aside className="hidden w-64 shrink-0 border-e border-border bg-surface lg:block">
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
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="باز کردن منو"
            onClick={() => setOpen(true)}
          >
            <MenuIcon />
          </Button>
          <span className="font-bold lg:hidden">{title}</span>
          <div className="ms-auto flex items-center gap-3">
            <div className="hidden text-end sm:block">
              <p className="text-sm font-medium" data-testid="current-user">
                {user.fullName}
              </p>
              <p className="text-xs text-muted-foreground">{user.roleName}</p>
            </div>
            <Button variant="outline" size="sm" icon={<LogoutIcon />} loading={leaving} onClick={logout}>
              خروج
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
    <Link href="/" className="flex items-center gap-2 px-4 py-4">
      <Image src="/brand/logo.png" alt="" width={32} height={32} />
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-bold">مرکز رشد و توسعه</span>
        <span className="text-xs text-muted-foreground">{title}</span>
      </span>
    </Link>
  );
}
