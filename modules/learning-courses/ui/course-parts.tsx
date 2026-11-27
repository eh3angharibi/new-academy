import { ActiveBadge, Badge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { categoryBadge } from "@/modules/competencies/ui/competency-parts";
import { courseSyllabusHref, criterionSourceOf, deliveryModeOf, learningTypeOf } from "../kinds";
import type { LearningCourseDto } from "../schema";

export const typeBadge = (c: Pick<LearningCourseDto, "learningType">) => {
  const t = learningTypeOf(c.learningType);
  return <Badge tone={t.tone}>{t.label}</Badge>;
};

export const deliveryBadge = (c: Pick<LearningCourseDto, "delivery">) => {
  const d = deliveryModeOf(c.delivery);
  return <Badge tone={d.tone}>{d.label}</Badge>;
};

export const hoursText = (c: Pick<LearningCourseDto, "durationHours">) =>
  `${toPersianDigits(String(c.durationHours).replace(".", "٫"))} ساعت`;

/** «مالی، فنی · میانی» / «همه‌ی گروه‌ها · همه‌ی سطوح». */
export const audienceText = (c: Pick<LearningCourseDto, "families" | "levelLabels">) =>
  `${c.families.length ? c.families.map((f) => f.name).join("، ") : "همه‌ی گروه‌های شغلی"} · ${
    c.levelLabels.length ? c.levelLabels.join("، ") : "همه‌ی سطوح"
  }`;

/** «۶۰ (پیشرفته)» / «—». */
const targetText = (t: LearningCourseDto["competencies"][number]) =>
  t.targetScore === null
    ? "—"
    : `${toPersianDigits(t.targetScore)}${t.targetLevel ? ` (${t.targetLevel})` : ""}`;

/** Everything about a course, for the list popup. */
export function CourseSummary({ c }: { c: LearningCourseDto }) {
  return (
    <div className="flex flex-col gap-5">
      <DetailList
        items={[
          { label: "نوع یادگیری", value: typeBadge(c) },
          { label: "شیوه‌ی ارائه", value: deliveryBadge(c) },
          { label: "کد", value: c.code },
          { label: "مدت", value: hoursText(c) },
          { label: "ارائه‌دهنده", value: c.provider },
          { label: "مدرس / منتور", value: c.instructor },
          { label: "مخاطب", value: audienceText(c) },
          { label: "حد نصاب قبولی", value: `${toPersianDigits(c.passThreshold)}٪` },
          { label: "حداقل گپ برای پیشنهاد", value: `بیشتر از ${toPersianDigits(c.minGap)}` },
          ...(deliveryModeOf(c.delivery).spotPlayer
            ? [{ label: "شناسه‌ی اسپات‌پلیر", value: c.spotPlayerCourseId }]
            : []),
          { label: "وضعیت", value: <ActiveBadge active={c.isActive} /> },
        ]}
      />
      {c.description && <p className="whitespace-pre-line text-sm leading-7">{c.description}</p>}

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">شایستگی‌های هدف</h3>
        {c.competencies.length ? (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border text-sm">
            {c.competencies.map((t) => (
              <li key={t.competencyId} className="flex flex-wrap items-center gap-2 p-2">
                <span className="font-medium">{t.name}</span>
                {categoryBadge(t)}
                {!t.isActive && <Badge tone="danger">غیرفعال</Badge>}
                <span className="ms-auto text-xs text-muted-foreground">
                  تا نمره {targetText(t)} · وزن {toPersianDigits(t.weight)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-warning">شایستگی هدفی ثبت نشده؛ این دوره پیشنهاد نمی‌شود.</p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">معیارهای ارزشیابی</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {c.criteria.map((k) => (
            <li key={k.label} className="flex flex-wrap gap-2">
              <span>{k.label}</span>
              <span className="text-muted-foreground">
                {toPersianDigits(k.share)}٪
                {k.source === "attendance" ? ` · ${criterionSourceOf(k.source).label}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {c.syllabus && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">سرفصل‌ها</h3>
          <ol className="list-decimal space-y-1 ps-5 text-sm leading-7">
            {c.syllabus
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((s, i) => (
                <li key={i}>{s}</li>
              ))}
          </ol>
        </section>
      )}

      {(c.syllabusFile || c.links.length > 0) && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">فایل و پیوندها</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {c.syllabusFile && (
              <li>
                <a href={courseSyllabusHref(c.id)} className="text-primary hover:underline">
                  {c.syllabusFile.name}
                </a>
              </li>
            )}
            {c.links.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {l.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
