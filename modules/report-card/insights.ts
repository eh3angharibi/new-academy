/**
 * Short analysis under each report-card chart (D-817): the person against the average of
 * everyone with a finalized result, and against the model’s expectation. Client-safe and pure.
 */
import { formatNumberFa } from "@/lib/date-fa";
import { round } from "@/lib/normalize";
import type { ProfileRow } from "./schema";

/** Within ±5 points of the average counts as «هم‌سطح». */
export const PEER_BAND = 5;

export type Verdict = "above" | "level" | "below" | "alone";

export type Insight = {
  verdict: Verdict;
  /** One-line headline, e.g. «بهتر از میانگین افراد (۷ امتیاز بالاتر)». */
  headline: string;
  /** Supporting sentences (strongest / weakest against peers, expectation). */
  details: string[];
};

/** «۱۲٫۴» — Persian digits and decimal separator, one decimal. */
const fa = (n: number) => formatNumberFa(round(n, 1));
/** «۷ امتیاز بالاتر» / «۳٫۵ امتیاز پایین‌تر»: the direction in words (signs flip in RTL text). */
const relative = (n: number) =>
  n === 0 ? "برابر" : `${fa(Math.abs(n))} امتیاز ${n > 0 ? "بالاتر" : "پایین‌تر"}`;
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/** Person vs peers for one group of scored competencies (null when nothing to compare). */
export function peerInsight(rows: ProfileRow[]): Insight | null {
  const scored = rows.filter((r) => r.score !== null);
  if (!scored.length) return null;
  const person = mean(scored.map((r) => r.score!));
  const details: string[] = [];

  const expected = scored.filter((r) => r.expectedScore !== null);
  const short = expected.filter((r) => r.gap !== null && r.gap > 0).sort((a, b) => b.gap! - a.gap!);
  if (expected.length) {
    details.push(
      short.length
        ? `در ${fa(short.length)} از ${fa(expected.length)} شایستگی پایین‌تر از سطح مورد انتظار است؛ بیشترین کسری: ${short[0]!.name}، ${fa(short[0]!.gap!)} امتیاز.`
        : `در همه‌ی ${fa(expected.length)} شایستگی به سطح مورد انتظار رسیده است.`,
    );
  }

  // Peers other than the person: an average of one result is the person’s own score.
  const compared = scored.filter((r) => r.average !== null && r.peers > 1);
  if (!compared.length) {
    return {
      verdict: "alone",
      headline: `میانگین فرد ${fa(person)} از ۱۰۰؛ هنوز نتیجه‌ی دیگری برای مقایسه با میانگین افراد نیست.`,
      details,
    };
  }
  const diff = mean(compared.map((r) => r.score! - r.average!));
  const verdict: Verdict = diff >= PEER_BAND ? "above" : diff <= -PEER_BAND ? "below" : "level";
  const headline =
    verdict === "above"
      ? `بهتر از میانگین افراد: به‌طور میانگین ${fa(diff)} امتیاز بالاتر.`
      : verdict === "below"
        ? `ضعیف‌تر از میانگین افراد: به‌طور میانگین ${fa(-diff)} امتیاز پایین‌تر.`
        : `هم‌سطح میانگین افراد (${relative(diff)}).`;

  const byDiff = [...compared].sort((a, b) => b.score! - b.average! - (a.score! - a.average!));
  const above = compared.filter((r) => r.score! > r.average!).length;
  details.unshift(`در ${fa(above)} از ${fa(compared.length)} شایستگی بالاتر از میانگین افراد است.`);
  const best = byDiff[0]!;
  const worst = byDiff[byDiff.length - 1]!;
  if (best.score! - best.average! > 0)
    details.push(`نقطه‌ی قوت نسبی: ${best.name}، ${relative(best.score! - best.average!)} از میانگین.`);
  if (worst !== best && worst.score! - worst.average! < 0) {
    details.push(`نیازمند توجه: ${worst.name}، ${relative(worst.score! - worst.average!)} از میانگین.`);
  }
  return { verdict, headline, details };
}

/** Person vs the model’s expected level for one group (the gap chart’s analysis). */
export function expectationInsight(rows: ProfileRow[]): Insight | null {
  const withExpected = rows.filter((r) => r.score !== null && r.expectedScore !== null);
  if (!withExpected.length) return null;
  const diffs = withExpected.map((r) => ({ r, d: r.score! - r.expectedScore! }));
  const met = diffs.filter((x) => x.d >= 0);
  const short = diffs.filter((x) => x.d < 0).sort((a, b) => a.d - b.d);
  const surplus = [...met].sort((a, b) => b.d - a.d);
  const verdict: Verdict = short.length === 0 ? "above" : met.length === 0 ? "below" : "level";
  const headline =
    verdict === "above"
      ? `در همه‌ی ${fa(withExpected.length)} شایستگی به سطح مورد انتظار رسیده یا از آن بالاتر است.`
      : verdict === "below"
        ? `در هیچ‌یک از ${fa(withExpected.length)} شایستگی به سطح مورد انتظار نرسیده است.`
        : `در ${fa(met.length)} از ${fa(withExpected.length)} شایستگی به سطح مورد انتظار رسیده است.`;
  const details: string[] = [];
  if (short.length) {
    details.push(
      `کسری‌ها: ${short.map((x) => `${x.r.name} (${fa(-x.d)} امتیاز)`).join("، ")} — اولویت برنامه‌ی توسعه.`,
    );
  }
  if (surplus.length && surplus[0]!.d > 0) {
    details.push(
      `بیشترین فاصله‌ی مثبت: ${surplus[0]!.r.name}، ${relative(surplus[0]!.d)} از سطح مورد انتظار.`,
    );
  }
  return { verdict, headline, details };
}
