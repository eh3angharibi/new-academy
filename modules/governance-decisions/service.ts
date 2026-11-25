import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { formatDateFa, isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertJobFamily } from "@/modules/job-families/service";
import { authorityOf, decisionBodyOf, type DecisionBody } from "./kinds";
import type { DecisionDto, DecisionValues } from "./schema";

registerTableLabels({ governance_decisions: "مصوبات ارکان" });

const include = {
  family: { select: { id: true, name: true } },
  _count: { select: { certificates: true, certEvents: true } },
} as const;
type Row = Prisma.GovernanceDecisionGetPayload<{ include: typeof include }>;

function toDto(r: Row): DecisionDto {
  return {
    id: r.id,
    body: r.body as DecisionBody,
    bodyLabel: decisionBodyOf(r.body).label,
    family: r.family,
    authority: authorityOf(r.body, r.family),
    number: r.number,
    decidedAt: isoDate(r.decidedAt)!,
    subject: r.subject,
    description: r.description,
    uses: { certificates: r._count.certificates, certificateEvents: r._count.certEvents },
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

async function toData(d: DecisionValues) {
  const familyId = d.body === "committee" ? d.familyId : null;
  if (familyId) await assertJobFamily(familyId);
  return {
    body: d.body,
    familyId,
    number: normalizeTitle(d.number),
    decidedAt: d.decidedAt,
    subject: normalizeTitle(d.subject),
    description: d.description,
  };
}

const getDto = async (id: string) => {
  const r = await db.governanceDecision.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

export const decisionService: CrudService<DecisionValues, DecisionValues, DecisionDto> = {
  /** `?body=` and `?familyId=` narrow the list. */
  async list(_user, query) {
    const body = query.get("body");
    const familyId = query.get("familyId");
    const rows = await db.governanceDecision.findMany({
      where: { ...(body ? { body } : {}), ...(familyId ? { familyId } : {}) },
      include,
      orderBy: [{ decidedAt: "desc" }, { number: "desc" }],
    });
    return rows.map(toDto);
  },
  async get(_user, id) {
    return /^[0-9a-f-]{36}$/i.test(id) ? getDto(id) : null;
  },
  async create(_user, values) {
    const r = await db.governanceDecision.create({ data: await toData(values) });
    return (await getDto(r.id))!;
  },
  async update(_user, id, values) {
    if (!(await db.governanceDecision.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    await db.governanceDecision.update({ where: { id }, data: await toData(values) });
    return (await getDto(id))!;
  },
  async remove(_user, id) {
    // Certificates and their events reference decisions with Restrict → Persian 409.
    await db.governanceDecision.delete({ where: { id } });
  },
};

/**
 * «شماره — تاریخ — موضوع (مرجع)» options, newest first. With `familyId`: that family's committee
 * plus the council and the centre's head.
 */
export async function decisionOptions(familyId?: string | null): Promise<SelectOption[]> {
  const rows = await db.governanceDecision.findMany({
    where: familyId ? { OR: [{ familyId }, { body: { not: "committee" } }] } : {},
    include: { family: { select: { name: true } } },
    orderBy: [{ decidedAt: "desc" }, { number: "desc" }],
    take: 500,
  });
  return rows.map((r) => ({
    value: r.id,
    label: `${r.number} — ${formatDateFa(r.decidedAt)} — ${r.subject} (${authorityOf(r.body, r.family)})`,
  }));
}

/** The decision must exist (empty ids pass). */
export async function assertDecision(id: string | null | undefined, field = "decisionId") {
  if (!id) return;
  if (!(await db.governanceDecision.findUnique({ where: { id }, select: { id: true } }))) {
    throw badRequest("مصوبه‌ی انتخاب‌شده معتبر نیست", { [field]: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  }
}
