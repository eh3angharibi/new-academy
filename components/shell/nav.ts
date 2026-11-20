import { DashboardIcon, HistoryIcon, ShieldIcon, UsersIcon, type IconType } from "@/components/ui/icons";
import type { Panel, PermissionKey } from "@/lib/permissions";

export type NavItem = {
  href: string;
  label: string;
  icon: IconType;
  permission?: PermissionKey;
  superOnly?: boolean;
};

/**
 * Menus per panel, in the order of the specification. Items are added here as each phase
 * ships; the server filters them by the user's permissions.
 */
export const NAV: Record<Panel, NavItem[]> = {
  admin: [
    { href: "/admin", label: "داشبورد", icon: DashboardIcon, permission: "admin.dashboard" },
    { href: "/admin/users", label: "مدیریت کاربران", icon: UsersIcon, permission: "admin.users" },
    { href: "/admin/roles", label: "نقش‌ها و دسترسی", icon: ShieldIcon, permission: "admin.roles" },
    { href: "/admin/audit-log", label: "گزارش تغییرات", icon: HistoryIcon, superOnly: true },
  ],
  assessor: [{ href: "/assessor", label: "داشبورد", icon: DashboardIcon, permission: "assessor.panel" }],
  viewer: [{ href: "/viewer", label: "داشبورد", icon: DashboardIcon, permission: "viewer.panel" }],
};
