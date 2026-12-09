/**
 * Imports a filled data-entry template (docs/data-entry/01..06, D-1202 / D-2101) into the DB
 * through the same services and zod schemas as the admin forms.
 *
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-data-entry.ts <file.xlsx> --dry-run
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-data-entry.ts <file.xlsx>
 *
 * - The template is recognised by its sheet names. Every row is checked first; if any row has an
 *   error nothing is written and the report lists the errors by sheet and row.
 * - Re-runnable: records that already exist (by name / national id / number) are skipped. Draft
 *   competency models of template 03 are updated from the file (the pre-filled rows), approved
 *   ones are left as they are.
 * - Every written record is audited (source: excel-import, file, sheet, row). Actor: the first
 *   super admin.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { adminUser, app } from "./scenario/common";

const LABEL = { created: "ثبت شد", updated: "به‌روز شد", skipped: "رد شد", error: "خطا" } as const;

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) {
    console.error("usage: tsx --require ./scripts/support/server-only-stub.cjs scripts/import-data-entry.ts <file.xlsx> [--dry-run]");
    process.exit(1);
  }
  const { readXlsx } = await import("../lib/xlsx-read");
  const { importWorkbook, TEMPLATES } = await import("../modules/data-import");
  const book = readXlsx(readFileSync(file));
  const result = await importWorkbook(book, { user: await adminUser(), file: path.basename(file), dryRun });
  const template = TEMPLATES.find((t) => t.key === result.template);
  console.log(`\nفایل: ${path.basename(file)}${template ? ` — قالب ${template.key}: ${template.title}` : ""}`);

  for (const kind of ["error", "created", "updated", "skipped"] as const) {
    const lines = result.lines.filter((l) => l.kind === kind);
    if (!lines.length) continue;
    console.log(`\n── ${LABEL[kind]} (${lines.length})`);
    for (const l of lines) console.log(`  [${l.sheet}${l.row ? ` ردیف ${l.row}` : ""}] ${l.text}`);
  }
  const errors = result.lines.filter((l) => l.kind === "error").length;
  console.log(
    `\n${
      result.written
        ? errors
          ? `نوشته شد، ولی ${errors} ردیف در نوشتن خطا داد (بالا).`
          : "همه‌ی ردیف‌ها نوشته شد."
        : errors
          ? `${errors} خطا — هیچ چیزی نوشته نشد. خطاها را در فایل اصلاح کنید و دوباره اجرا کنید.`
          : "بررسی بدون خطا بود (--dry-run: چیزی نوشته نشد)."
    }`,
  );
  await (await app()).$disconnect();
  process.exit(errors ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
