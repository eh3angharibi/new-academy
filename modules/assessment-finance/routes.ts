import "server-only";
import { requireAccess } from "@/lib/access";
import { crudRoutes } from "@/lib/crud";
import { formatNumberFa } from "@/lib/date-fa";
import { badRequest, notFound } from "@/lib/errors";
import { created, handle } from "@/lib/http";
import { saveUpload, uploadResponse } from "@/lib/uploads";
import { CONTRACT_FILE_MIMES, contractFileId, contractService } from "./contracts";
import { costService } from "./costs";
import { currencyOf } from "./kinds";
import { contractSchema, costSchema } from "./schema";

/** Finance is its own permission, never implied by «کانون ارزیابی» (D-1407). */
export const FINANCE_RULE = { permission: "admin.assessment_finance" } as const;

/** GET/POST /api/admin/assessment-contracts and GET/PUT/DELETE …/<id> (audited with field diffs). */
export const contractRoutes = crudRoutes({
  resource: "assessment_contracts",
  label: "قرارداد کانون",
  read: FINANCE_RULE,
  createSchema: contractSchema,
  updateSchema: contractSchema,
  service: contractService,
  summary: (c) => `${c.number} — ${c.title} (${formatNumberFa(c.totalAmount)} ${c.currencyLabel})`,
});

/** GET/POST /api/admin/assessment-costs and GET/PUT/DELETE …/<id> (DELETE is refused: void instead). */
export const costRoutes = crudRoutes({
  resource: "assessment_center_costs",
  label: "هزینه‌ی کانون",
  read: FINANCE_RULE,
  createSchema: costSchema,
  updateSchema: costSchema,
  service: costService,
  summary: (c) =>
    `${c.title} — ${formatNumberFa(c.amount)} ${currencyOf(c.currency).label} (${c.kindLabel}${c.methodLabel ? `، ${c.methodLabel}` : ""}; ${c.statusLabel})`,
});

/** POST multipart `{ file }` → a contract document; the form then sends its id in `files`. */
export const contractUploadRoute = handle(async (req: Request) => {
  const user = await requireAccess(req, FINANCE_RULE);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("بدنه‌ی درخواست معتبر نیست");
  }
  const file = await saveUpload(user, form.get("file"), CONTRACT_FILE_MIMES);
  return created({ message: "فایل بارگذاری شد", file });
});

type FileCtx = { params: Promise<{ id: string; fileId: string }> };

/** GET one document of a contract (download). */
export const contractFileRoute = handle(async (req: Request, ctx: FileCtx) => {
  await requireAccess(req, FINANCE_RULE);
  const { id, fileId } = await ctx.params;
  const uploadId = /^[0-9a-f-]{36}$/i.test(id) && /^[0-9a-f-]{36}$/i.test(fileId) ? await contractFileId(id, fileId) : null;
  const res = uploadId ? await uploadResponse(uploadId, "attachment") : null;
  if (!res) throw notFound("فایل یافت نشد");
  return res;
});
