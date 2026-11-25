import { Suspense } from "react";
import { StatTile, TilesSkeleton } from "@/components/charts/tiles";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { HistoryIcon, ShieldIcon, UsersIcon } from "@/components/ui/icons";
import { CardTitle, PageHeader } from "@/components/ui/layout";
import { can, hasAccess, requirePage } from "@/lib/access";
import { formatNumberFa } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { toPersianDigits } from "@/lib/normalize";
import type { KpiScope } from "@/modules/dashboard/kpis";
import { KpiRow } from "@/modules/dashboard/ui/kpi-row";
import {
  ActivityBlock,
  AssessmentBlock,
  LearningBlock,
  OrganizingBlock,
  PeopleBlock,
  SectionSkeleton,
} from "@/modules/dashboard/ui/sections";
import { currentJalaliYear } from "@/modules/learning-plans/kinds";
import { overviewYears } from "@/modules/learning-plans/overview";

export const metadata = { title: "داشبورد مدیریت" };

/** System counters for the people who administer the platform itself. */
async function SystemTiles({ users, roles, changes }: { users: boolean; roles: boolean; changes: boolean }) {
  const [u, r, c] = await Promise.all([
    users ? db.user.count() : null,
    roles ? db.role.count() : null,
    changes ? db.adminChangeLog.count() : null,
  ]);
  const tiles = [
    u !== null && (
      <StatTile key="u" label="کاربران" icon={UsersIcon} href="/admin/users" value={formatNumberFa(u)} />
    ),
    r !== null && (
      <StatTile key="r" label="نقش‌ها" icon={ShieldIcon} href="/admin/roles" value={formatNumberFa(r)} />
    ),
    c !== null && (
      <StatTile
        key="c"
        label="تغییرات ثبت‌شده"
        icon={HistoryIcon}
        href="/admin/audit-log"
        value={formatNumberFa(c)}
      />
    ),
  ].filter(Boolean);
  if (!tiles.length) return null;
  return (
    <section className="mt-8">
      <CardTitle>مدیریت سامانه</CardTitle>
      <div className="grid gap-3 sm:grid-cols-3">{tiles}</div>
    </section>
  );
}

export default async function AdminDashboard({ searchParams }: PageProps<"/admin">) {
  const user = await requirePage({ permission: "admin.dashboard" });
  const scope: KpiScope = {
    people: can(user, "admin.hr_core"),
    posts: can(user, "admin.job_positions"),
    assessment: can(user, "admin.assessment_center"),
    learning: can(user, "admin.learning_development"),
    organizing: can(user, "admin.organizing"),
  };
  const years = await overviewYears();
  const { year: raw } = await searchParams;
  const year = years.includes(Number(raw)) ? Number(raw) : currentJalaliYear();

  return (
    <>
      <PageHeader
        title={`${user.firstName} عزیز، خوش آمدید`}
        description={`نمای کلی سامانه · نقش شما: ${user.role.name}`}
      />
      {years.length > 1 && (
        <FilterTabs
          label="سال"
          tabs={years.map((y) => ({
            href: `/admin?year=${y}`,
            label: toPersianDigits(y),
            active: y === year,
          }))}
        />
      )}
      <Suspense key={year} fallback={<TilesSkeleton />}>
        <KpiRow scope={scope} year={year} />
      </Suspense>
      {/* Each block streams on its own, so a slow one never holds the others (D-1104). */}
      {scope.people && (
        <Suspense fallback={<SectionSkeleton />}>
          <PeopleBlock posts={scope.posts} />
        </Suspense>
      )}
      {scope.assessment && (
        <Suspense key={`a${year}`} fallback={<SectionSkeleton />}>
          <AssessmentBlock year={year} />
        </Suspense>
      )}
      {scope.learning && (
        <Suspense key={`l${year}`} fallback={<SectionSkeleton />}>
          <LearningBlock year={year} />
        </Suspense>
      )}
      {scope.organizing && (
        <Suspense fallback={<SectionSkeleton />}>
          <OrganizingBlock />
        </Suspense>
      )}
      {scope.people && (
        <Suspense fallback={<SectionSkeleton cards={1} />}>
          <ActivityBlock />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <SystemTiles
          users={can(user, "admin.users")}
          roles={can(user, "admin.roles")}
          changes={hasAccess(user, { superOnly: true })}
        />
      </Suspense>
    </>
  );
}
