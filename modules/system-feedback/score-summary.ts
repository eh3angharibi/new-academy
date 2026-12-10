import { formatNumberFa } from "@/lib/date-fa";
import { round } from "@/lib/normalize";
import type { FeedbackRow } from "./schema";

type Answer = FeedbackRow["answers"][keyof FeedbackRow["answers"]];

export function summarizeScores(answers: Answer[]) {
  let total = 0;
  let count = 0;
  for (const answer of answers) {
    if (answer === undefined) continue;
    total += Number(answer);
    count++;
  }
  const average = count ? round(total / count, 1) : null;
  return { count, label: average === null ? "بدون امتیاز" : `${formatNumberFa(average)} از ۵` };
}
