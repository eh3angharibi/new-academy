"use client";

import { useWatch } from "react-hook-form";
import { NumberField, SelectField, TextareaField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { Badge } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { parseNumber, toPersianDigits } from "@/lib/normalize";
import { levelFor } from "@/modules/rating-scales/levels";
import { ratingSheetSchema, type RatingSheet, type SheetCompetency } from "../schema";

const PASS_OPTIONS = [
  { value: "pass", label: "قبول" },
  { value: "fail", label: "رد" },
];

/** «سطح: پیشرفته» under a score input, from the competency’s scale. */
function LevelHint({ name, levels }: { name: string; levels: SheetCompetency["levels"] }) {
  const v = useWatch({ name });
  const level = levelFor(levels, parseNumber(v));
  return level ? <span className="text-xs text-muted-foreground">سطح: {level.title}</span> : null;
}

function CompetencyHead({ k }: { k: SheetCompetency }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{k.name}</span>
        <Badge>{k.categoryLabel}</Badge>
        {k.scoring === "gate" && <Badge tone="danger">قبول/رد</Badge>}
        {k.scoring === "descriptive" && <Badge>توصیفی</Badge>}
      </div>
      {k.indicators.length > 0 && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none">
            شاخص‌های رفتاری ({toPersianDigits(k.indicators.length)})
          </summary>
          <ol className="mt-1 list-decimal space-y-0.5 ps-5 leading-6">
            {k.indicators.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

const cellKey = (e: string, k: string) => `${e}:${k}`;

/**
 * One assessor’s sheet for one candidate (D-810): per exercise, a score (or pass/fail) and the
 * observed evidence for each competency. `api` is the assessor-panel or admin endpoint.
 */
export function RatingSheetForm({
  sheet,
  api,
  back,
  onBehalf,
}: {
  sheet: RatingSheet;
  api: string;
  back: string;
  /** Admin entry: the assessor’s id is sent with the sheet. */
  onBehalf?: boolean;
}) {
  const saved = new Map(sheet.ratings.map((r) => [cellKey(r.exerciseId, r.competencyId), r]));
  const cells = sheet.exercises.flatMap((e) => e.competencies.map((k) => ({ e: e.id, k })));
  const index = new Map(cells.map((c, i) => [cellKey(c.e, c.k.id), i]));
  const total = cells.length;

  if (!total) {
    return (
      <p className="text-sm text-muted-foreground">
        برای این فرد شایستگی‌ای در تمرین‌های کانون تعیین نشده است (تمرین‌ها یا مدل شایستگی را بررسی کنید).
      </p>
    );
  }

  return (
    <ResourceForm
      schema={ratingSheetSchema}
      defaultValues={{
        assessorId: onBehalf ? sheet.assessor.id : "",
        ratings: cells.map(({ e, k }) => {
          const r = saved.get(cellKey(e, k.id));
          return {
            exerciseId: e,
            competencyId: k.id,
            score: r?.score == null ? "" : String(r.score),
            passed: r?.passed == null ? "" : r.passed ? "pass" : "fail",
            evidence: r?.evidence ?? "",
          };
        }),
      }}
      action={{ url: api, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
      submitLabel="ذخیره‌ی نمره‌ها"
    >
      {sheet.exercises
        .filter((e) => e.competencies.length)
        .map((e) => (
          <section key={e.id} className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <h3 className="flex flex-wrap items-baseline gap-2 text-base font-bold">
              {e.toolName}
              <span className="text-xs font-normal text-muted-foreground">
                {e.methodLabel}
                {e.sessionDate ? ` · ${formatDateFa(e.sessionDate)}` : ""}
              </span>
            </h3>
            {e.competencies.map((k) => {
              const p = `ratings.${index.get(cellKey(e.id, k.id))}`;
              return (
                <div
                  key={k.id}
                  className="grid gap-3 border-t border-border pt-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,3fr)]"
                >
                  <CompetencyHead k={k} />
                  {k.scoring === "gate" ? (
                    <SelectField
                      name={`${p}.passed`}
                      label="نتیجه"
                      options={PASS_OPTIONS}
                      placeholder="ثبت نشده"
                    />
                  ) : (
                    <div className="flex flex-col gap-1">
                      <NumberField
                        name={`${p}.score`}
                        label={k.scoring === "descriptive" ? "نمره (اختیاری)" : "نمره (۰ تا ۱۰۰)"}
                      />
                      <LevelHint name={`${p}.score`} levels={k.levels} />
                    </div>
                  )}
                  <TextareaField name={`${p}.evidence`} label="شواهد رفتاری" rows={2} />
                </div>
              );
            })}
          </section>
        ))}
    </ResourceForm>
  );
}

/** Read-only sheet (locked centre or finalized result). */
export function RatingSheetView({ sheet }: { sheet: RatingSheet }) {
  const saved = new Map(sheet.ratings.map((r) => [cellKey(r.exerciseId, r.competencyId), r]));
  return (
    <div className="flex flex-col gap-4">
      {sheet.exercises
        .filter((e) => e.competencies.length)
        .map((e) => (
          <section key={e.id} className="flex flex-col gap-2 rounded-xl border border-border p-4">
            <h3 className="text-base font-bold">{e.toolName}</h3>
            {e.competencies.map((k) => {
              const r = saved.get(cellKey(e.id, k.id));
              const value =
                k.scoring === "gate"
                  ? r?.passed == null
                    ? "—"
                    : r.passed
                      ? "قبول"
                      : "رد"
                  : r?.score == null
                    ? "—"
                    : toPersianDigits(r.score);
              return (
                <div key={k.id} className="flex flex-col gap-1 border-t border-border pt-2 text-sm">
                  <div className="flex justify-between gap-2">
                    <span>{k.name}</span>
                    <span className="tabular-nums font-medium">{value}</span>
                  </div>
                  {r?.evidence && <p className="text-xs text-muted-foreground">{r.evidence}</p>}
                </div>
              );
            })}
          </section>
        ))}
    </div>
  );
}
