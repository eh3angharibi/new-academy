import Link from "next/link";
import { HistoryIcon, ShieldIcon, UsersIcon, type IconType } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { can, hasAccess, requirePage } from "@/lib/access";
import { db } from "@/lib/db";
import { toPersianDigits } from "@/lib/normalize";

export const metadata = { title: "داشبورد مدیریت" };

export default async function AdminDashboard() {
  const user = await requirePage({ permission: "admin.dashboard" });
  const [users, roles, changes] = await Promise.all([
    can(user, "admin.users") ? db.user.count() : null,
    can(user, "admin.roles") ? db.role.count() : null,
    hasAccess(user, { superOnly: true }) ? db.adminChangeLog.count() : null,
  ]);
  const tiles: { href: string; label: string; value: number | null; icon: IconType }[] = [
    { href: "/admin/users", label: "کاربران", value: users, icon: UsersIcon },
    { href: "/admin/roles", label: "نقش‌ها", value: roles, icon: ShieldIcon },
    { href: "/admin/audit-log", label: "تغییرات ثبت‌شده", value: changes, icon: HistoryIcon },
  ];
  return (
    <>
      <PageHeader title={`${user.firstName} عزیز، خوش آمدید`} description={`نقش شما: ${user.role.name}`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles
          .filter((t) => t.value !== null)
          .map(({ href, label, value, icon: Icon }) => (
            <Link key={href} href={href}>
              <Card className="flex items-center gap-4 transition hover:border-primary">
                <span className="rounded-lg bg-primary/10 p-3 text-primary">
                  <Icon className="size-6" aria-hidden />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <span className="text-2xl font-bold tabular-nums">{toPersianDigits(value ?? 0)}</span>
                </span>
              </Card>
            </Link>
          ))}
      </div>
    </>
  );
}
