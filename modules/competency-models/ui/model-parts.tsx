import Link from "next/link";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { COMPETENCY_CATEGORIES } from "@/modules/competencies/categories";
import { categoryBadge, scoringBadge } from "@/modules/competencies/ui/competency-parts";
import { MODELS_HREF, modelStatusOf } from "../rules";
import type { CompetencyModelDto } from "../schema";

export const statusBadge = (m: Pick<CompetencyModelDto, "status">) => {
  const s = modelStatusOf(m.status);
  return <Badge tone={s.tone}>{s.label}</Badge>;
};

export const versionText = (m: Pick<CompetencyModelDto, "version">) => `نسخه‌ی ${toPersianDigits(m.version)}`;

/** «گروه مالی · میانی، پایه» / «همه‌ی گروه‌ها · همه‌ی سطوح». */
export const scopeText = (m: Pick<CompetencyModelDto, "family" | "levelLabels">) =>
  `${m.family?.name ?? "همه‌ی گروه‌های شغلی"} · ${m.levelLabels.length ? m.levelLabels.join("، ") : "همه‌ی سطوح"}`;

export const entryPathText = (m: Pick<CompetencyModelDto, "entryPath">) =>
  m.entryPath?.name ?? "عمومی (همه‌ی نحوه‌های ورود)";

/** «۶۰ (پیشرفته)», «قبول/رد», «توصیفی». */
export function expectedText(it: CompetencyModelDto["items"][number]) {
  if (it.scoring === "gate") return "قبول/رد";
  if (it.scoring === "descriptive") return "توصیفی";
  if (it.expectedScore === null) return "—";
  return `${toPersianDigits(it.expectedScore)}${it.expectedLevel ? ` (${it.expectedLevel})` : ""}`;
}

/** Items grouped by category in the fixed category order. */
export function ModelItems({ m }: { m: CompetencyModelDto }) {
  const groups = COMPETENCY_CATEGORIES.map((c) => ({
    ...c,
    items: m.items.filter((it) => it.category === c.value),
  })).filter((g) => g.items.length);
  if (!groups.length) return <p className="text-sm text-muted-foreground">شایستگی‌ای در این مدل نیست.</p>;
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <section key={g.value} className="flex flex-col gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            {categoryBadge({ category: g.value })}
            <span className="text-xs font-normal text-muted-foreground">
              {toPersianDigits(g.items.length)} شایستگی
            </span>
          </h3>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  <th className="p-2 text-start font-medium">شایستگی</th>
                  <th className="p-2 text-start font-medium">سنجش</th>
                  <th className="p-2 text-start font-medium">مورد انتظار</th>
                  <th className="p-2 text-start font-medium">وزن</th>
                  <th className="p-2 text-start font-medium">الزامی</th>
                </tr>
              </thead>
              <tbody>
                {g.items.map((it) => (
                  <tr key={it.competencyId} className="border-t border-border">
                    <td className="p-2">
                      {it.name}
                      {!it.isActive && (
                        <Badge tone="danger" className="ms-2">
                          غیرفعال
                        </Badge>
                      )}
                    </td>
                    <td className="p-2">{scoringBadge(it)}</td>
                    <td className="p-2 tabular-nums">{expectedText(it)}</td>
                    <td className="p-2 tabular-nums">{toPersianDigits(it.weight)}</td>
                    <td className="p-2">{it.isRequired ? "بله" : "اختیاری"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

/** Header facts of a model: shared by the list popup and the model page. */
export function ModelFacts({ m }: { m: CompetencyModelDto }) {
  return (
    <div className="flex flex-col gap-3">
      <DetailList
        items={[
          { label: "وضعیت", value: statusBadge(m) },
          { label: "نسخه", value: versionText(m) },
          { label: "گروه شغلی و سطوح", value: scopeText(m) },
          { label: "نحوه‌ی ورود", value: entryPathText(m) },
          { label: "تاریخ تأیید", value: m.approvedAt ? formatDateFa(m.approvedAt) : null },
          { label: "مرجع تأیید", value: m.approvalRef },
        ]}
      />
      {m.description && <p className="whitespace-pre-line text-sm leading-7">{m.description}</p>}
      {m.versions.length > 1 && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          نسخه‌ها:
          {m.versions.map((v) =>
            v.id === m.id ? (
              <Badge key={v.id} tone="primary">
                {toPersianDigits(v.version)} · {modelStatusOf(v.status).label}
              </Badge>
            ) : (
              <Link key={v.id} href={`${MODELS_HREF}/${v.id}`} className="text-primary hover:underline">
                {toPersianDigits(v.version)} · {modelStatusOf(v.status).label}
              </Link>
            ),
          )}
        </p>
      )}
    </div>
  );
}
