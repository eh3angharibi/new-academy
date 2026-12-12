import "server-only";
import type { ReactNode } from "react";
import { hasAccess, requirePage } from "@/lib/access";
import { PANELS, type Panel } from "@/lib/permissions";
import { AppShell } from "./app-shell";
import { navItems } from "./nav";

/** Server wrapper for a panel: checks access and filters the menu by permissions. */
export async function PanelLayout({ panel, children }: { panel: Panel; children: ReactNode }) {
  const user = await requirePage({ panel });
  const allowedHrefs = navItems(panel)
    .filter((i) => hasAccess(user, { permission: i.permission, anyOf: i.anyOf, superOnly: i.superOnly }))
    .map((i) => i.href);
  const title = PANELS.find((p) => p.key === panel)!.title;
  return (
    <AppShell
      panel={panel}
      title={title}
      allowedHrefs={allowedHrefs}
      user={{ fullName: user.fullName, roleName: user.role.name }}
      otherPanels={PANELS.filter((p) => p.key !== panel && user.panels.includes(p.key))}
    >
      {children}
    </AppShell>
  );
}
