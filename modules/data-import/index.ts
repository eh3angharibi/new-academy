import "server-only";
import type { CurrentUser } from "@/lib/auth/session";
import type { XlsxBook } from "@/lib/xlsx-read";
import { ASSESSMENT_SHEETS, importAssessmentBanks, importCourses, LEARNING_SHEETS } from "./banks";
import { COMPETENCY_SHEETS, importCompetencies } from "./competencies";
import { hasSheet, ImportRun, type ReportLine } from "./core";
import { FINANCE_SHEETS, importFinance } from "./finance";
import { importOrg, ORG_SHEETS } from "./org";
import { importPeople, PEOPLE_SHEETS } from "./people";

/** The data-entry templates (docs/data-entry, D-1202) and their importers (D-2101). */
export const TEMPLATES = [
  { key: "01", title: "ساختار سازمانی، عناوین شغلی و پست‌ها", sheets: ORG_SHEETS, run: importOrg },
  { key: "02", title: "افراد و انتصابات", sheets: PEOPLE_SHEETS, run: importPeople },
  { key: "03", title: "شایستگی‌ها و مدل‌های شایستگی", sheets: COMPETENCY_SHEETS, run: importCompetencies },
  { key: "04", title: "بانک ارزیابان و ابزار", sheets: ASSESSMENT_SHEETS, run: importAssessmentBanks },
  { key: "05", title: "دوره‌های آموزشی", sheets: LEARNING_SHEETS, run: importCourses },
  { key: "06", title: "قراردادها و هزینه‌های کانون", sheets: FINANCE_SHEETS, run: importFinance },
] as const;

/** The template a workbook was made from: the one with the most matching sheet names. */
export function detectTemplate(book: XlsxBook) {
  const scored = TEMPLATES.map((t) => ({ t, n: t.sheets.filter((s) => hasSheet(book, s)).length }));
  const best = scored.sort((a, b) => b.n - a.n)[0];
  return best && best.n > 0 ? best.t : null;
}

export type ImportResult = {
  template: string | null;
  /** True only when the write pass ran (no check errors and not a dry run). */
  written: boolean;
  lines: ReportLine[];
};

/**
 * Imports one filled template. The check pass validates everything; the write pass runs only
 * when the check found no error and `dryRun` is off, so a file is never half imported because of
 * a typo. Service rules checked only on write (seat capacity, overlapping seats, model scope
 * clashes) can still fail single rows of the write pass; those rows are reported.
 */
export async function importWorkbook(
  book: XlsxBook,
  opts: { user: CurrentUser; file: string; dryRun: boolean },
): Promise<ImportResult> {
  const template = detectTemplate(book);
  if (!template) {
    return {
      template: null,
      written: false,
      lines: [{ sheet: "", row: null, kind: "error", text: "این فایل با هیچ‌کدام از قالب‌های ورود داده (۰۱ تا ۰۶) جور نیست" }],
    };
  }
  const check = new ImportRun("check", opts.user, opts.file);
  await template.run(book, check);
  if (check.errors.length || opts.dryRun) return { template: template.key, written: false, lines: check.lines };
  const write = new ImportRun("write", opts.user, opts.file);
  await template.run(book, write);
  return { template: template.key, written: true, lines: write.lines };
}
