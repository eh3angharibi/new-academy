import "server-only";
import type { CurrentUser } from "@/lib/auth/session";
import { logAdminChange } from "@/lib/audit";
import { badRequest, toAppError } from "@/lib/errors";
import type { XlsxBook } from "@/lib/xlsx-read";
import { searchKey, toEnglishDigits } from "@/lib/normalize";

/**
 * Shared machinery of the data-entry importers (D-2101). A workbook is imported in two passes:
 * `check` resolves every reference and validates every row with the form's zod schema without
 * writing; only when it finds no error does `write` run, row by row, through the services.
 */
export type Mode = "check" | "write";

export type ImportRow = {
  sheet: string;
  /** Excel row number (header = 1). */
  row: number;
  /** Trimmed cell text under a header ("" when empty or the column is missing). */
  get(header: string): string;
  /** `get` with "" → undefined (lets zod defaults apply). */
  opt(header: string): string | undefined;
};

export type Outcome = { kind: "created" | "updated" | "skipped" | "read"; text: string };
export const created = (text: string): Outcome => ({ kind: "created", text });
export const updated = (text: string): Outcome => ({ kind: "updated", text });
export const skipped = (text: string): Outcome => ({ kind: "skipped", text });
/** A detail row taken in by its parent record (reported with the parent, not on its own). */
export const read = (): Outcome => ({ kind: "read", text: "" });

export type ReportLine = { sheet: string; row: number | null; kind: Exclude<Outcome["kind"], "read"> | "error"; text: string };

const headerKey = (h: string) => searchKey(h.replace(/\*/g, "").trim());

/** Rows of one sheet with values looked up by header; an absent sheet gives no rows. */
export function sheetRows(book: XlsxBook, sheet: string): ImportRow[] {
  const key = headerKey(sheet);
  const found = [...book.entries()].find(([name]) => headerKey(name) === key);
  if (!found) return [];
  const [head = [], ...rest] = found[1];
  const index = new Map(head.map((h, i) => [headerKey(h), i]));
  return rest.flatMap((cells, i) => {
    if (!cells.some((c) => c !== "")) return [];
    const get = (h: string) => {
      const at = index.get(headerKey(h));
      return at === undefined ? "" : (cells[at] ?? "");
    };
    return [{ sheet: found[0], row: i + 2, get, opt: (h: string) => get(h) || undefined }];
  });
}

export const hasSheet = (book: XlsxBook, sheet: string) =>
  [...book.keys()].some((name) => headerKey(name) === headerKey(sheet));

/** Error text of a failed row, field errors included (zod paths are mapped by `labels`). */
export function errorText(e: unknown, labels: Record<string, string> = {}): string {
  const err = toAppError(e);
  if (err.status === 500 && e instanceof Error) return `خطای داخلی: ${e.message}`;
  const fields = Object.entries(err.fieldErrors ?? {}).map(([k, v]) => `${labels[k.split(".")[0]!] ?? k}: ${v}`);
  return fields.length ? `${err.message} — ${fields.join("؛ ")}` : err.message;
}

export class ImportRun {
  readonly lines: ReportLine[] = [];

  constructor(
    readonly mode: Mode,
    readonly user: CurrentUser,
    readonly file: string,
  ) {}

  get errors() {
    return this.lines.filter((l) => l.kind === "error");
  }

  fail(sheet: string, row: number | null, text: string) {
    this.lines.push({ sheet, row, kind: "error", text });
  }

  /** Runs `fn` per row; a thrown error becomes a report line and the next row continues. */
  async each(rows: ImportRow[], fn: (r: ImportRow) => Promise<Outcome>, labels?: Record<string, string>) {
    for (const r of rows) {
      try {
        const o = await fn(r);
        if (o.kind !== "read") this.lines.push({ sheet: r.sheet, row: r.row, kind: o.kind, text: o.text });
      } catch (e) {
        this.fail(r.sheet, r.row, errorText(e, labels));
      }
    }
  }

  /** Audit entry of a record written by the import (write pass only). */
  async audit(resource: string, id: string, summary: string, r: ImportRow, action: "create" | "update" = "create") {
    await logAdminChange({
      actor: this.user,
      action,
      resource,
      resourceId: id,
      summary,
      metadata: { source: "excel-import", file: this.file, sheet: r.sheet, row: r.row },
    });
  }
}

// ── Cell parsers ──

/** A label (or code) of a fixed scale → its value; "" → undefined. */
export function pick<T extends { value: string | number; label: string }>(
  options: readonly T[],
  text: string,
  what: string,
): T["value"] | undefined {
  if (!text) return undefined;
  const k = searchKey(text);
  const hit = options.find((o) => searchKey(o.label) === k || searchKey(String(o.value)) === k);
  if (!hit) throw badRequest(`«${text}» برای «${what}» معتبر نیست؛ یکی از گزینه‌های فهرست را بنویسید`);
  return hit.value;
}

const YES = new Set(["بله", "اری", "yes", "y", "true", "1", "✓", "✔", "x"].map(searchKey));
const NO = new Set(["خیر", "نه", "no", "n", "false", "0"].map(searchKey));
/** «بله/خیر» → boolean; "" → undefined. */
export function yesNo(text: string, what: string): boolean | undefined {
  if (!text) return undefined;
  const k = searchKey(text);
  if (YES.has(k)) return true;
  if (NO.has(k)) return false;
  throw badRequest(`«${what}» باید «بله» یا «خیر» باشد`);
}

/** Ids / codes typed as numbers lose leading zeros in Excel: pad to `len` digits. */
export function digits(text: string, len: number): string | undefined {
  const s = toEnglishDigits(text).replace(/[\s-]/g, "").replace(/\.0+$/, "");
  if (!s) return undefined;
  return /^\d+$/.test(s) && s.length < len ? s.padStart(len, "0") : s;
}

/** Numbers: Persian digits and thousands separators accepted; "" → undefined. */
export const num = (text: string) => (text ? toEnglishDigits(text).replace(/[,٬\s]/g, "") : undefined);

/** Several «سطح: …» yes/no columns → management levels (1..4); none = every level. */
export function levelsOf(r: ImportRow, levels: readonly { value: number; label: string }[]): number[] {
  return levels.filter((l) => yesNo(r.get(`سطح: ${l.label}`), `سطح: ${l.label}`)).map((l) => l.value);
}
