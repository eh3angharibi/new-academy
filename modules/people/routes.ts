import "server-only";
import { requireAccess } from "@/lib/access";
import { crudRoutes } from "@/lib/crud";
import { badRequest, notFound } from "@/lib/errors";
import { created, handle } from "@/lib/http";
import { saveUpload, uploadResponse } from "@/lib/uploads";
import { isPersonFileSlot, PERSON_FILE_SLOTS } from "./constants";
import { personSchema } from "./schema";
import { personFileId, personService } from "./service";

const rule = { permission: "admin.hr_core" } as const;

export const personRoutes = crudRoutes({
  resource: "people",
  label: "فرد",
  read: rule,
  createSchema: personSchema,
  updateSchema: personSchema,
  service: personService,
  summary: (p) => (p.nationalId ? `${p.fullName} (${p.nationalId})` : p.fullName),
});

/**
 * POST multipart `{ slot: "photo" | "resume", file }` → stores the file (type checked by its
 * bytes) and returns its id; the form then sends `photoId` / `resumeId` with the profile.
 */
export const personUploadRoute = handle(async (req: Request) => {
  const user = await requireAccess(req, rule);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("بدنه‌ی درخواست معتبر نیست");
  }
  const slot = String(form.get("slot") ?? "");
  if (!isPersonFileSlot(slot)) throw badRequest("نوع فایل باید عکس یا رزومه باشد");
  const file = await saveUpload(user, form.get("file"), PERSON_FILE_SLOTS[slot].mimes);
  return created({ message: "فایل بارگذاری شد", file });
});

type FileCtx = { params: Promise<{ id: string; slot: string }> };

/** GET a profile's photo (inline) or résumé (download), with the same access as the profile. */
export const personFileRoute = handle(async (req: Request, ctx: FileCtx) => {
  const user = await requireAccess(req, rule);
  const { id, slot } = await ctx.params;
  if (!isPersonFileSlot(slot) || !/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  const fileId = await personFileId(user, id, slot);
  const res = fileId ? await uploadResponse(fileId, slot === "photo" ? "inline" : "attachment") : null;
  if (!res) throw notFound("فایل یافت نشد");
  return res;
});
