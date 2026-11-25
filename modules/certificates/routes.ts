import "server-only";
import { requireAccess } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import { crudRoutes } from "@/lib/crud";
import { notFound } from "@/lib/errors";
import { handle, ok, parseBody } from "@/lib/http";
import { certEventKindOf } from "./kinds";
import { actionSchema, certificateSchema, issueSchema } from "./schema";
import { certificateService, getCertificateDto } from "./service";
import { applyCertificateAction, issueCertificate } from "./workflow";

const rule = { permission: "admin.organizing" } as const;
const summary = (c: { person: { fullName: string }; family: { name: string }; levelLabel: string }) =>
  `${c.person.fullName} — ${c.family.name} (${c.levelLabel})`;

/** GET/POST /api/admin/certificates and GET/PUT/DELETE …/<id> (edit/delete only while pending). */
export const certificateRoutes = crudRoutes({
  resource: "professional_certificates",
  label: "گواهینامه",
  read: rule,
  createSchema: certificateSchema,
  updateSchema: certificateSchema,
  service: certificateService,
  summary,
});

type Ctx = { params: Promise<{ id: string }> };

async function load(ctx: Ctx) {
  const cert = await getCertificateDto((await ctx.params).id);
  if (!cert) throw notFound();
  return cert;
}

/** POST /api/admin/certificates/<id>/issue. */
export const issueRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const cert = await load(ctx);
  const values = await parseBody(req, issueSchema);
  const { number } = await issueCertificate(user, cert.id, values);
  await logAdminChange({
    actor: user,
    action: "update",
    resource: "professional_certificates",
    resourceId: cert.id,
    summary: `صدور گواهینامه‌ی ${number} — ${summary(cert)}`,
  });
  return ok({ message: `گواهینامه با شماره‌ی ${number} صادر شد`, item: { id: cert.id } });
});

/** POST /api/admin/certificates/<id>/actions — renew, upgrade, downgrade or revoke. */
export const actionRoute = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, rule);
  const cert = await load(ctx);
  const values = await parseBody(req, actionSchema);
  const shownId = await applyCertificateAction(user, cert.id, values);
  const label = certEventKindOf(values.kind).label;
  await logAdminChange({
    actor: user,
    action: "update",
    resource: "professional_certificates",
    resourceId: cert.id,
    summary: `${label} گواهینامه‌ی ${cert.number} — ${summary(cert)}`,
  });
  return ok({ message: `${label} گواهینامه ثبت شد`, item: { id: shownId } });
});
