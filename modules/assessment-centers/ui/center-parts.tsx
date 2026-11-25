import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { CANDIDATE_STATUSES, centerStatusOf, SATISFACTORY_PERCENT } from "../kinds";
import type { CenterDto, CenterQuality } from "../schema";

export const centerStatusBadge = (c: Pick<CenterDto, "status">) => {
  const s = centerStatusOf(c.status);
  return <Badge tone={s.tone}>{s.label}</Badge>;
};

export function centerPeriodText(c: Pick<CenterDto, "startDate" | "endDate">) {
  if (c.startDate && c.endDate && c.startDate !== c.endDate) {
    return `${formatDateFa(c.startDate)} تا ${formatDateFa(c.endDate)}`;
  }
  return c.startDate ? formatDateFa(c.startDate) : "—";
}

/** «۷۲٪ — رضایت‌بخش (۳ فرم)» or «بدون ارزیابی». */
export function qualityText(q: CenterQuality) {
  if (q.percent === null) return "بدون ارزیابی";
  return `${toPersianDigits(q.percent)}٪ — ${q.satisfactory ? "رضایت‌بخش" : "نیازمند بهبود"} (${toPersianDigits(q.reviews)} فرم)`;
}

export const qualityBadge = (q: CenterQuality) =>
  q.percent === null ? (
    <span className="text-muted-foreground">—</span>
  ) : (
    <Badge
      tone={q.satisfactory ? "success" : "warning"}
      title={`حد رضایت: ${toPersianDigits(SATISFACTORY_PERCENT)}٪`}
    >
      {qualityText(q)}
    </Badge>
  );

/** «۱۲ نفر: ۵ حاضر، ۲ غایب، …». */
export function candidatesText(c: Pick<CenterDto, "candidates">) {
  if (!c.candidates.total) return "—";
  const parts = CANDIDATE_STATUSES.filter((s) => c.candidates.byStatus[s.value]).map(
    (s) => `${toPersianDigits(c.candidates.byStatus[s.value]!)} ${s.label}`,
  );
  return `${toPersianDigits(c.candidates.total)} نفر: ${parts.join("، ")}`;
}

/** Facts of a centre: shared by the list popup and the centre page. */
export function CenterFacts({ c }: { c: CenterDto }) {
  return (
    <div className="flex flex-col gap-3">
      <DetailList
        items={[
          { label: "کد", value: <span dir="ltr">{c.code}</span> },
          { label: "وضعیت", value: centerStatusBadge(c) },
          { label: "نحوه‌ی ورود", value: c.entryPath.name },
          { label: "زمان برگزاری", value: centerPeriodText(c) },
          { label: "مجری", value: c.executor },
          { label: "محل", value: c.venue },
          {
            label: "فرمول نتیجه‌ی نهایی",
            value: `${toPersianDigits(c.centerWeight)}٪ نمره‌ی کانون + ${toPersianDigits(c.psychologyWeight)}٪ نمره‌ی روانشناسی`,
          },
          { label: "شرکت‌کنندگان", value: candidatesText(c) },
          { label: "تیم", value: `${toPersianDigits(c.team.length)} نفر` },
          { label: "تمرین‌ها", value: `${toPersianDigits(c.exercises.length)} تمرین` },
          { label: "کیفیت کانون", value: qualityBadge(c.quality) },
          ...(c.status === "cancelled" ? [{ label: "دلیل لغو", value: c.cancelReason }] : []),
        ]}
      />
      {c.description && <p className="whitespace-pre-line text-sm leading-7">{c.description}</p>}
    </div>
  );
}

/** Team as a compact table. */
export function TeamList({ c }: { c: CenterDto }) {
  if (!c.team.length)
    return <p className="text-sm text-muted-foreground">هنوز عضوی به تیم اضافه نشده است.</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {c.team.map((t) => (
        <li
          key={t.assessorId}
          className="flex items-center justify-between gap-2 rounded-lg border border-border p-3"
        >
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium">{t.fullName}</span>
            <span className="truncate text-xs text-muted-foreground">
              {t.organization ?? (t.isExternal ? "خارج از بنیاد" : "—")}
            </span>
          </div>
          <Badge tone={t.role === "lead" ? "primary" : "neutral"}>{t.roleLabel}</Badge>
        </li>
      ))}
    </ul>
  );
}

/** Exercise × competency matrix: rows = competencies, columns = exercises. */
export function ExerciseMatrix({ c }: { c: CenterDto }) {
  if (!c.exercises.length)
    return <p className="text-sm text-muted-foreground">هنوز تمرینی تعریف نشده است.</p>;
  const comps = new Map<string, string>();
  for (const e of c.exercises) for (const k of e.competencies) comps.set(k.id, k.name);
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-surface-muted text-xs text-muted-foreground">
          <tr>
            <th className="p-2 text-start font-medium">شایستگی \ تمرین</th>
            {c.exercises.map((e) => (
              <th key={e.id} className="p-2 text-center font-medium">
                <div>{e.toolName}</div>
                <div className="font-normal">
                  {e.methodLabel}
                  {e.sessionDate ? ` · ${formatDateFa(e.sessionDate)}` : ""}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...comps].map(([id, name]) => (
            <tr key={id} className="border-t border-border">
              <td className="p-2">{name}</td>
              {c.exercises.map((e) => (
                <td key={e.id} className="p-2 text-center text-primary">
                  {e.competencies.some((k) => k.id === id) ? "●" : ""}
                </td>
              ))}
            </tr>
          ))}
          {!comps.size && (
            <tr>
              <td colSpan={c.exercises.length + 1} className="p-3 text-center text-muted-foreground">
                برای تمرین‌ها شایستگی‌ای انتخاب نشده است
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
