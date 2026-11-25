import "server-only";
import { cache } from "react";
import type { SharePart } from "@/components/charts/share";
import { JALALI_MONTHS, dateToJalali, formatNumberFa } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { round } from "@/lib/normalize";
import { learningOverview } from "@/modules/learning-plans/overview";

/** One overview per request: the KPI row and the learning section share it. */
export const cachedLearningOverview = cache(learningOverview);

export type LearningSection = {
  /** Cumulative realised man-hours by month, and the straight-line target (null = no plan). */
  cumulative: (number | null)[];
  target: (number | null)[];
  holdings: { label: string; value: number }[];
  perPersonTarget: number | null;
  quarters: { label: string; planned: number; actual: number }[];
  mix: SharePart[];
};

/**
 * Learning in a Jalali year (D-1104). Hours sit in the month the run started (the overview assigns
 * runs to years the same way, D-912); an undated run falls in the month its results were recorded.
 */
export async function learningSection(year: number): Promise<LearningSection> {
  const o = await cachedLearningOverview(year);
  const enrollments = await db.learningEnrollment.findMany({
    where: { earnedHours: { gt: 0 }, run: { status: "finished" } },
    select: { earnedHours: true, run: { select: { startDate: true, finishedAt: true } } },
  });
  const monthly = JALALI_MONTHS.map(() => 0);
  for (const e of enrollments) {
    const d = e.run.startDate ?? e.run.finishedAt;
    if (!d) continue;
    const j = dateToJalali(d);
    if (j.jy === year) monthly[j.jm - 1]! += e.earnedHours!.toNumber();
  }
  let acc = 0;
  // The current year stops at this month (no flat line into the future).
  const now = dateToJalali(new Date());
  const lastMonth = year === now.jy ? now.jm : year < now.jy ? 12 : 0;
  const cumulative = monthly.map((h, i) => {
    acc = round(acc + h, 1);
    return i < lastMonth ? acc : null;
  });
  const yearTarget = o.manHours.target;

  return {
    cumulative,
    target: JALALI_MONTHS.map((_, i) =>
      yearTarget === null ? null : Math.round((yearTarget * (i + 1)) / 12),
    ),
    holdings: o.holdings
      .map((h) => ({ label: h.name, value: h.perPerson.actual }))
      .sort((a, b) => b.value - a.value),
    perPersonTarget: o.perPerson.target,
    quarters: o.quarters
      .filter((q) => q.quarter !== 0 || q.plannedRuns || q.actualRuns)
      .map((q) => ({ label: q.label, planned: q.plannedRuns, actual: q.actualRuns })),
    mix: o.mix.map((m) => ({
      key: m.value,
      label: m.label,
      value: m.hours,
      detail: `${formatNumberFa(m.hours)} نفر-ساعت`,
    })),
  };
}
