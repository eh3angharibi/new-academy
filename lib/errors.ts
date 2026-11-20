/**
 * Application errors. Every error that reaches a user is Persian and never contains
 * internal details (error.message of unknown errors is only logged on the server).
 */
import { ZodError } from "zod";

export type FieldErrors = Record<string, string>;

export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (msg = "درخواست نامعتبر است", fieldErrors?: FieldErrors) =>
  new AppError(400, msg, fieldErrors);
export const unauthorized = (msg = "ابتدا وارد حساب کاربری شوید") => new AppError(401, msg);
export const forbidden = (msg = "شما به این بخش دسترسی ندارید") => new AppError(403, msg);
export const notFound = (msg = "مورد درخواستی یافت نشد") => new AppError(404, msg);
export const conflict = (msg: string, fieldErrors?: FieldErrors) => new AppError(409, msg, fieldErrors);
export const tooManyRequests = (msg = "تعداد درخواست‌ها بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید") =>
  new AppError(429, msg);

/**
 * Persian labels for database tables, used to explain FK violations
 * («این مورد در شرکت‌ها استفاده شده است»). Each phase registers its tables.
 */
const TABLE_LABELS = new Map<string, string>();
/** Persian labels for unique columns (`table.column` or `column`). */
const FIELD_LABELS = new Map<string, string>();

export function registerTableLabels(labels: Record<string, string>) {
  for (const [k, v] of Object.entries(labels)) TABLE_LABELS.set(k, v);
}
export function registerFieldLabels(labels: Record<string, string>) {
  for (const [k, v] of Object.entries(labels)) FIELD_LABELS.set(k, v);
}

function tableFromConstraint(constraint: string): string | undefined {
  // Postgres default FK name: <table>_<column>_fkey → longest registered table prefix wins.
  let best: string | undefined;
  for (const table of TABLE_LABELS.keys()) {
    if (constraint.startsWith(`${table}_`) && (!best || table.length > best.length)) best = table;
  }
  return best;
}

type PrismaLikeError = {
  code?: string;
  meta?: Record<string, unknown> & {
    target?: string[] | string;
    field_name?: string;
    modelName?: string;
    driverAdapterError?: {
      cause?: {
        kind?: string;
        constraint?: { fields?: string[]; index?: string };
        originalCode?: string;
      };
    };
  };
};

function isPrismaError(e: unknown): e is PrismaLikeError {
  return (
    typeof e === "object" &&
    e !== null &&
    typeof (e as PrismaLikeError).code === "string" &&
    /^P\d{4}$/.test((e as PrismaLikeError).code ?? "")
  );
}

/**
 * Splits the column part of a Postgres index name («holding_id_short_name») into columns.
 * Registered field labels are matched greedily (longest first); the rest becomes one column.
 */
function columnsFromIndexPart(part: string): string[] {
  const words = part.split("_").filter(Boolean);
  const cols: string[] = [];
  let i = 0;
  let pending: string[] = [];
  while (i < words.length) {
    let matched = 0;
    for (let j = words.length; j > i; j -= 1) {
      if (FIELD_LABELS.has(words.slice(i, j).join("_"))) {
        matched = j - i;
        break;
      }
    }
    if (matched === 0 && words[i + 1] === "id") matched = 2; // foreign-key columns «x_id»
    if (matched) {
      if (pending.length) cols.push(pending.join("_"));
      pending = [];
      cols.push(words.slice(i, i + matched).join("_"));
      i += matched;
    } else {
      pending.push(words[i]);
      i += 1;
    }
  }
  if (pending.length) cols.push(pending.join("_"));
  return cols;
}

function uniqueFields(e: PrismaLikeError): string[] {
  const cause = e.meta?.driverAdapterError?.cause as
    { constraint?: { fields?: string[]; index?: string }; table?: string } | undefined;
  if (cause?.constraint?.fields?.length) return cause.constraint.fields.map((f) => f.replace(/"/g, ""));
  const index = cause?.constraint?.index;
  if (index && cause?.table && index.startsWith(`${cause.table}_`)) {
    const part = index.slice(cause.table.length + 1).replace(/_(key|pkey|idx)$/, "");
    return part === "pkey" || index.endsWith("_pkey") ? [] : columnsFromIndexPart(part);
  }
  const t = e.meta?.target;
  if (Array.isArray(t)) return t;
  if (typeof t === "string") return [t];
  return [];
}

function fkConstraint(e: PrismaLikeError): string {
  const cause = e.meta?.driverAdapterError?.cause;
  return cause?.constraint?.index ?? (e.meta?.field_name as string | undefined) ?? "";
}

/** Converts known Prisma errors to AppError; returns null for anything else. */
export function mapPrismaError(e: unknown): AppError | null {
  if (!isPrismaError(e)) return null;
  switch (e.code) {
    case "P2002": {
      // Scope columns («holding_id») are context, not the duplicated value itself.
      const all = uniqueFields(e);
      const own = all.filter((f) => !f.endsWith("_id"));
      const fields = own.length ? own : all;
      const labels = fields.map((f) => FIELD_LABELS.get(f) ?? FIELD_LABELS.get(snakeToCamel(f)));
      const fieldErrors: FieldErrors = {};
      const msg =
        labels.every(Boolean) && labels.length
          ? `مقدار «${labels.join("، ")}» تکراری است و قبلاً ثبت شده است`
          : "این مورد تکراری است و قبلاً ثبت شده است";
      for (const f of fields) fieldErrors[snakeToCamel(f)] = "این مقدار تکراری است";
      return conflict(msg, fields.length ? fieldErrors : undefined);
    }
    case "P2003": {
      const table = tableFromConstraint(fkConstraint(e));
      const where = table ? TABLE_LABELS.get(table) : undefined;
      return conflict(
        where
          ? `این مورد در «${where}» استفاده شده است و قابل حذف نیست؛ به‌جای حذف آن را غیرفعال کنید`
          : "این مورد در بخش‌های دیگر استفاده شده است و قابل حذف نیست؛ به‌جای حذف آن را غیرفعال کنید",
      );
    }
    case "P2025":
      return notFound();
    case "P2014":
      return conflict("این مورد به رکوردهای دیگر وابسته است و قابل حذف نیست");
    default:
      return null;
  }
}

export function zodToFieldErrors(err: ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Normalizes any thrown value into an AppError; unknown errors become a generic 500. */
export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  if (e instanceof ZodError) return badRequest("اطلاعات وارد شده معتبر نیست", zodToFieldErrors(e));
  const mapped = mapPrismaError(e);
  if (mapped) return mapped;
  return new AppError(500, "خطای داخلی سرور رخ داد؛ لطفاً دوباره تلاش کنید");
}

function snakeToCamel(s: string) {
  return s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}
