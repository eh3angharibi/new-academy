import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon, EditIcon, JobIcon } from "@/components/ui/icons";
import { Badge, Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { toPersianDigits } from "@/lib/normalize";
import { defaultChildKind, orgUnitKindLabel } from "@/modules/org-units/kinds";
import { orgUnitService } from "@/modules/org-units/service";
import { OrgTree } from "@/modules/org-units/ui/org-tree";
import {
  ORG_UNITS_API,
  POSITIONS_HREF,
  POSITIONS_RULE,
  STRUCTURE_HREF,
  structureHref,
} from "@/modules/positions/paths";
import { toWorkPostRows } from "@/modules/work-posts/schema";
import { workPostService } from "@/modules/work-posts/service";
import { WorkPostTable } from "@/modules/work-posts/ui/work-post-table";

export const metadata = { title: "ساختار سازمانی و پست‌ها" };

export default async function StructurePage({ searchParams }: PageProps<"/admin/positions/structure">) {
  const user = await requirePage(POSITIONS_RULE);
  const { unit } = await searchParams;
  const unitId = typeof unit === "string" ? unit : null;
  const units = await orgUnitService.list(user, new URLSearchParams());
  const selected = unitId ? units.find((u) => u.id === unitId) : null;
  if (unitId && !selected) notFound();

  const byId = new Map(units.map((u) => [u.id, u]));
  const ancestors = [];
  for (let p = selected?.parentId ? byId.get(selected.parentId) : undefined; p;) {
    ancestors.unshift(p);
    p = p.parentId ? byId.get(p.parentId) : undefined;
  }
  const children = units.filter((u) => u.parentId === (selected?.id ?? null));
  const posts = await workPostService.list(
    user,
    new URLSearchParams(selected ? { orgUnitId: selected.id } : {}),
  );

  return (
    <>
      <PageHeader
        title="ساختار سازمانی و پست‌ها"
        description="درخت سازمان («کجا») و پست‌های هر واحد («کدام صندلی»)"
        actions={
          <LinkButton href={POSITIONS_HREF} variant="outline" icon={<BackIcon />}>
            مشخصات شغل
          </LinkButton>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Card className="lg:sticky lg:top-4">
          <OrgTree units={units} selectedId={selected?.id ?? null} />
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <nav
              aria-label="مسیر"
              className="mb-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
            >
              <Link href={STRUCTURE_HREF} className="hover:text-primary">
                کل سازمان
              </Link>
              {ancestors.map((a) => (
                <span key={a.id} className="flex items-center gap-1">
                  <span aria-hidden>/</span>
                  <Link href={structureHref(a.id)} className="hover:text-primary">
                    {a.name}
                  </Link>
                </span>
              ))}
            </nav>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-lg font-bold">{selected?.name ?? "کل سازمان"}</h2>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  {selected && <Badge tone="primary">{selected.kindLabel}</Badge>}
                  {selected && !selected.isActive && <Badge tone="danger">غیرفعال</Badge>}
                  {selected?.code && <span dir="ltr">{selected.code}</span>}
                  {selected &&
                    [
                      selected.shortName && `نام کوتاه: ${selected.shortName}`,
                      selected.industry && `صنعت: ${selected.industry}`,
                      selected.domainLabel && `حوزه: ${selected.domainLabel}`,
                      selected.operatingModelLabel && `نوع: ${selected.operatingModelLabel}`,
                      selected.provinceName && `استان: ${selected.provinceName}`,
                    ]
                      .filter(Boolean)
                      .map((t) => <span key={t as string}>{t} ·</span>)}
                  <span>
                    {toPersianDigits(children.length)} زیرمجموعه · {toPersianDigits(posts.length)} پست · ظرفیت{" "}
                    {toPersianDigits(posts.reduce((n, p) => n + p.capacity, 0))} نفر
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <LinkButton
                  href={`${STRUCTURE_HREF}/units/new${selected ? `?parent=${selected.id}` : ""}`}
                  variant="outline"
                  icon={<AddIcon />}
                >
                  {selected
                    ? `افزودن ${orgUnitKindLabel(defaultChildKind(selected.kind))}`
                    : "واحد اصلی جدید"}
                </LinkButton>
                {selected && (
                  <>
                    <LinkButton href={`${STRUCTURE_HREF}/posts/new?unit=${selected.id}`} icon={<JobIcon />}>
                      پست جدید
                    </LinkButton>
                    <LinkButton
                      href={`${STRUCTURE_HREF}/units/${selected.id}/edit`}
                      variant="outline"
                      icon={<EditIcon />}
                    >
                      ویرایش
                    </LinkButton>
                    <DeleteButton
                      url={`${ORG_UNITS_API}/${selected.id}`}
                      what={`«${selected.name}»`}
                      redirectTo={structureHref(selected.parentId)}
                      size="md"
                    />
                  </>
                )}
              </div>
            </div>
          </Card>

          {children.length > 0 && (
            <Card>
              <CardTitle>{selected ? "زیرمجموعه‌ها" : "واحدهای اصلی"}</CardTitle>
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {children.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={structureHref(c.id)}
                      className="flex flex-col gap-1 rounded-lg border border-border p-3 transition-colors hover:border-primary/50 hover:bg-surface-muted/50"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{c.name}</span>
                        {!c.isActive && <Badge tone="danger">غیرفعال</Badge>}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {c.kindLabel} · {toPersianDigits(c.childCount)} زیرمجموعه ·{" "}
                        {toPersianDigits(c.postCount)} پست
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <CardTitle>{selected ? "پست‌های این واحد" : "همه‌ی پست‌های سازمان"}</CardTitle>
            {units.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                ابتدا با «واحد اصلی جدید» ریشه‌ی سازمان (مثلاً بنیاد یا هلدینگ) را تعریف کنید.
              </p>
            ) : (
              <WorkPostTable {...toWorkPostRows(posts)} showUnit={!selected} />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
