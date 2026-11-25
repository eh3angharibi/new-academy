"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useWatch } from "react-hook-form";
import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { FormGrid } from "@/components/ui/form-field";
import { RetryIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { apiDelete } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import { parseNumber, toPersianDigits } from "@/lib/normalize";
import {
  CANDIDATES_API,
  RECOMMENDATIONS,
  optionsOf,
  recommendationOf,
} from "@/modules/assessment-centers/kinds";
import { levelFor } from "@/modules/rating-scales/levels";
import { computeResults } from "../results";
import {
  integrationSchema,
  type IntegrationInput,
  type IntegrationItem,
  type IntegrationView,
} from "../schema";

const PASS_OPTIONS = [
  { value: "pass", label: "قبول" },
  { value: "fail", label: "رد" },
];
const fa = (n: number | null) => (n === null ? "—" : toPersianDigits(n));

/** Raw ratings of one competency: who gave what in which exercise. */
function RawRatings({ it }: { it: IntegrationItem }) {
  if (!it.ratings.length) return <p className="text-xs text-muted-foreground">هنوز نمره‌ای ثبت نشده است.</p>;
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {it.ratings.map((r, i) => (
        <li key={i} className="flex flex-col">
          <span>
            <strong>{r.assessor}</strong> · {r.exercise}:{" "}
            <span className="tabular-nums">
              {r.passed !== null ? (r.passed ? "قبول" : "رد") : fa(r.score)}
            </span>
          </span>
          {r.evidence && <span className="text-muted-foreground">{r.evidence}</span>}
        </li>
      ))}
    </ul>
  );
}

/** «سطح: پیشرفته · گپ: ۵» under a consensus score. */
function ConsensusHint({ name, it }: { name: string; it: IntegrationItem }) {
  const n = parseNumber(useWatch({ name }));
  const level = levelFor(it.levels, n);
  const gap = n !== null && it.expectedScore !== null ? it.expectedScore - n : null;
  return (
    <span className="text-xs text-muted-foreground">
      {level ? `سطح: ${level.title}` : ""}
      {gap !== null ? ` · گپ: ${toPersianDigits(gap)}${gap <= 0 ? " (در حد انتظار)" : ""}` : ""}
    </span>
  );
}

/** Live preview of the scores finalization will store. */
function Preview({ view }: { view: IntegrationView }) {
  const items = useWatch<IntegrationInput, "items">({ name: "items" });
  const r = computeResults(
    view.items.map((it, i) => ({
      category: it.category,
      scoring: it.scoring,
      weight: it.weight,
      consensusScore: parseNumber(items?.[i]?.consensusScore),
      passed: items?.[i]?.passed === "pass" ? true : items?.[i]?.passed === "fail" ? false : null,
    })),
    view.weights,
  );
  return (
    <div className="grid gap-3 rounded-xl bg-surface-muted p-4 sm:grid-cols-4">
      {[
        ["نمره‌ی کانون", fa(r.centerScore)],
        ["نمره‌ی روانشناسی", fa(r.psychologyScore)],
        [
          `نتیجه‌ی نهایی (${toPersianDigits(view.weights.centerWeight)}/${toPersianDigits(view.weights.psychologyWeight)})`,
          fa(r.finalScore),
        ],
        ["دروازه", r.gatePassed === null ? "—" : r.gatePassed ? "قبول" : "رد"],
      ].map(([label, value]) => (
        <div key={label} className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">{label}</span>
          <span className="text-xl font-bold tabular-nums">{value}</span>
        </div>
      ))}
    </div>
  );
}

/** The integration session of one candidate (D-811); `back` is the centre page. */
export function IntegrationForm({ view, back }: { view: IntegrationView; back: string }) {
  const api = `${CANDIDATES_API}/${view.candidate.id}/integration`;
  return (
    <ResourceForm
      schema={integrationSchema}
      defaultValues={{
        items: view.items.map((it) => ({
          competencyId: it.id,
          consensusScore: it.consensusScore === null ? "" : String(it.consensusScore),
          passed: it.passed === null ? "" : it.passed ? "pass" : "fail",
          note: it.note ?? "",
        })),
        developabilityScore:
          view.result.developabilityScore === null ? "" : String(view.result.developabilityScore),
        recommendation: view.result.recommendation ?? "",
        growthCenterOpinion: view.result.growthCenterOpinion ?? "",
        centerExpertOpinion: view.result.centerExpertOpinion ?? "",
        strengths: view.result.strengths ?? "",
        developmentAreas: view.result.developmentAreas ?? "",
        finalize: false,
      }}
      action={{ url: api, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
    >
      {view.items.map((it, i) => (
        <section
          key={it.id}
          className="grid gap-3 rounded-xl border border-border p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,2fr)]"
        >
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{it.name}</span>
              <Badge>{it.categoryLabel}</Badge>
              {!it.isRequired && <Badge>اختیاری</Badge>}
            </div>
            <span className="text-xs text-muted-foreground">
              {it.scoring === "gate"
                ? `دروازه · رأی‌ها: ${toPersianDigits(it.raw.passVotes)} قبول، ${toPersianDigits(it.raw.failVotes)} رد`
                : `مورد انتظار: ${fa(it.expectedScore)} · میانگین خام: ${fa(it.raw.average)}`}
            </span>
          </div>
          <RawRatings it={it} />
          <div className="flex flex-col gap-2">
            {it.scoring === "gate" ? (
              <SelectField
                name={`items.${i}.passed`}
                label="نتیجه‌ی توافقی"
                options={PASS_OPTIONS}
                placeholder="ثبت نشده"
              />
            ) : (
              <>
                <NumberField
                  name={`items.${i}.consensusScore`}
                  label={it.scoring === "descriptive" ? "نمره‌ی توصیفی (اختیاری)" : "نمره‌ی توافقی"}
                />
                <ConsensusHint name={`items.${i}.consensusScore`} it={it} />
              </>
            )}
            <TextField name={`items.${i}.note`} label="یادداشت جلسه" maxLength={1000} />
          </div>
        </section>
      ))}
      <Preview view={view} />
      <FormGrid>
        <NumberField name="developabilityScore" label="توسعه‌پذیری (۰ تا ۱۰۰)" />
        <SelectField
          name="recommendation"
          label="توصیه"
          options={optionsOf(RECOMMENDATIONS)}
          placeholder="تعیین نشده"
        />
      </FormGrid>
      <FormGrid>
        <TextareaField name="strengths" label="نقاط قوت" rows={3} />
        <TextareaField name="developmentAreas" label="زمینه‌های توسعه" rows={3} />
        <TextareaField name="growthCenterOpinion" label="نظر تخصصی مرکز رشد" rows={3} />
        <TextareaField name="centerExpertOpinion" label="نظر خبره‌ی کانون" rows={3} />
      </FormGrid>
      <CheckboxField
        name="finalize"
        label="نهایی‌سازی و قفل نتیجه"
        hint="همه‌ی شایستگی‌های الزامی باید نمره‌ی توافقی داشته باشند؛ پس از نهایی‌سازی، نمره‌ی ارزیابان و نیم‌رخ قفل می‌شود و در کارنامه‌ی فرد می‌نشیند"
      />
    </ResourceForm>
  );
}

/** A finalized result, read-only, with «بازگشایی». */
export function IntegrationResult({ view }: { view: IntegrationView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const r = view.result;
  const rec = r.recommendation ? recommendationOf(r.recommendation) : null;
  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "نمره‌ی کانون", value: fa(r.centerScore) },
          { label: "نمره‌ی روانشناسی", value: fa(r.psychologyScore) },
          { label: "نتیجه‌ی نهایی", value: fa(r.finalScore) },
          { label: "توسعه‌پذیری", value: fa(r.developabilityScore) },
          { label: "دروازه", value: r.gatePassed === null ? "—" : r.gatePassed ? "قبول" : "رد" },
          { label: "توصیه", value: rec ? <Badge tone={rec.tone}>{rec.label}</Badge> : null },
          { label: "نقاط قوت", value: r.strengths },
          { label: "زمینه‌های توسعه", value: r.developmentAreas },
          { label: "نظر تخصصی مرکز رشد", value: r.growthCenterOpinion },
          { label: "نظر خبره‌ی کانون", value: r.centerExpertOpinion },
          { label: "نهایی‌کننده", value: r.finalizedBy },
        ]}
      />
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-xs text-muted-foreground">
            <tr>
              <th className="p-2 text-start font-medium">شایستگی</th>
              <th className="p-2 text-start font-medium">مورد انتظار</th>
              <th className="p-2 text-start font-medium">توافقی</th>
              <th className="p-2 text-start font-medium">گپ</th>
            </tr>
          </thead>
          <tbody>
            {view.items.map((it) => {
              const gap =
                it.consensusScore !== null && it.expectedScore !== null
                  ? it.expectedScore - it.consensusScore
                  : null;
              return (
                <tr key={it.id} className="border-t border-border">
                  <td className="p-2">{it.name}</td>
                  <td className="p-2 tabular-nums">{fa(it.expectedScore)}</td>
                  <td className="p-2 tabular-nums">
                    {it.scoring === "gate"
                      ? it.passed === null
                        ? "—"
                        : it.passed
                          ? "قبول"
                          : "رد"
                      : fa(it.consensusScore)}
                  </td>
                  <td className={`p-2 tabular-nums ${gap !== null && gap > 0 ? "text-danger" : ""}`}>
                    {fa(gap)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div>
        <Button
          variant="outline"
          icon={<RetryIcon />}
          loading={busy}
          onClick={async () => {
            const okay = await confirmDialog({
              title: "بازگشایی نتیجه",
              message:
                "نتیجه‌ی نهایی باز می‌شود تا اصلاح شود و دوباره نهایی‌سازی لازم است. این کار در گزارش تغییرات ثبت می‌شود.",
              confirmText: "بازگشایی",
            });
            if (!okay) return;
            setBusy(true);
            try {
              const res = await apiDelete<{ message?: string }>(
                `${CANDIDATES_API}/${view.candidate.id}/integration`,
              );
              notify.success(res.message);
              router.refresh();
            } catch (e) {
              notify.error(e);
            } finally {
              setBusy(false);
            }
          }}
        >
          بازگشایی نتیجه
        </Button>
      </div>
    </div>
  );
}
