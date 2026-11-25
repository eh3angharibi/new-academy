import { Badge, DetailList } from "@/components/ui/layout";
import { ScaleBar } from "@/modules/rating-scales/ui/scale-parts";
import { competencyCategoryOf, scoringModeOf } from "../categories";
import type { CompetencyDto } from "../schema";

export const categoryBadge = (c: Pick<CompetencyDto, "category">) => {
  const k = competencyCategoryOf(c.category);
  return <Badge tone={k.tone}>{k.label}</Badge>;
};

export const scoringBadge = (c: Pick<CompetencyDto, "scoring">) => {
  const s = scoringModeOf(c.scoring);
  return <Badge tone={s.tone}>{s.label}</Badge>;
};

/** «مقیاس پیش‌فرض (نام)» when the competency uses the default, else the scale's name. */
export const scaleText = (c: Pick<CompetencyDto, "scaleId" | "scale">) =>
  !c.scale ? "—" : c.scaleId ? c.scale.name : `پیش‌فرض (${c.scale.name})`;

/** Everything about a competency, for the list popup. */
export function CompetencySummary({ c }: { c: CompetencyDto }) {
  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "دسته", value: categoryBadge(c) },
          { label: "نحوه‌ی سنجش", value: scoringBadge(c) },
          { label: "کد", value: c.code },
          { label: "مقیاس سطح‌بندی", value: scaleText(c) },
          {
            label: "وضعیت",
            value: <Badge tone={c.isActive ? "success" : "danger"}>{c.isActive ? "فعال" : "غیرفعال"}</Badge>,
          },
        ]}
      />
      {c.scale && c.scoring !== "gate" && <ScaleBar levels={c.scale.levels} />}
      {c.description && <p className="whitespace-pre-line text-sm leading-7">{c.description}</p>}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">شاخص‌های رفتاری</h3>
        {c.indicators.length ? (
          <ol className="list-decimal space-y-1 ps-5 text-sm leading-7">
            {c.indicators.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">شاخصی ثبت نشده است.</p>
        )}
      </div>
    </div>
  );
}
