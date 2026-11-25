import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, notFound } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { decisionLabel } from "@/modules/certificates/service";
import { proposalKindOf, proposalStatusOf } from "./kinds";
import type { ProposalDto, ProposalValues } from "./schema";

const include = {
  core: { select: { title: true } },
  program: { select: { id: true, title: true } },
  decision: {
    select: {
      id: true,
      number: true,
      decidedAt: true,
      subject: true,
      body: true,
      family: { select: { name: true } },
    },
  },
  authors: { include: { person: { select: { id: true, firstName: true, lastName: true } } } },
} as const satisfies Prisma.CoreProposalInclude;
type Row = Prisma.CoreProposalGetPayload<{ include: typeof include }>;

const toDto = (r: Row): ProposalDto => ({
  id: r.id,
  coreId: r.coreId,
  coreTitle: r.core.title,
  program: r.program,
  kind: r.kind as ProposalDto["kind"],
  kindLabel: proposalKindOf(r.kind).label,
  title: r.title,
  description: r.description,
  raisedOn: isoDate(r.raisedOn)!,
  status: r.status as ProposalDto["status"],
  statusLabel: proposalStatusOf(r.status).label,
  decision: r.decision ? { id: r.decision.id, label: decisionLabel(r.decision) } : null,
  authors: r.authors.map((a) => ({ id: a.person.id, fullName: fullName(a.person) })),
  note: r.note,
});

const getDto = async (id: string) => {
  const r = await db.coreProposal.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

/**
 * Program in the same core; authors who are (or were) members of the core; an approval needs a
 * decision of the high committee of the core's job family (D-1015).
 */
async function validate(d: ProposalValues) {
  const core = await db.expertCore.findUnique({ where: { id: d.coreId }, select: { familyId: true } });
  if (!core) throw badRequest("هسته‌ی انتخاب‌شده معتبر نیست", { coreId: "نامعتبر" });
  if (d.programId) {
    const p = await db.coreProgram.findUnique({ where: { id: d.programId }, select: { coreId: true } });
    if (p?.coreId !== d.coreId) throw badRequest("برنامه باید از همین هسته باشد", { programId: "نامعتبر" });
  }
  const authors = [...new Set(d.authorIds)];
  if (authors.length) {
    const members = await db.coreMembership.findMany({
      where: { coreId: d.coreId, personId: { in: authors } },
      distinct: ["personId"],
      select: { personId: true },
    });
    if (members.length !== authors.length) {
      throw badRequest("پیشنهاددهندگان باید عضو این هسته باشند", { authorIds: "نامعتبر" });
    }
  }
  if (d.decisionId) {
    const dec = await db.governanceDecision.findUnique({
      where: { id: d.decisionId },
      select: { body: true, familyId: true },
    });
    if (!dec) throw badRequest("مصوبه‌ی انتخاب‌شده معتبر نیست", { decisionId: "نامعتبر" });
    if (d.status === "approved" && (dec.body !== "committee" || dec.familyId !== core.familyId)) {
      throw badRequest("تأیید پیشنهاد باید با مصوبه‌ی کمیته‌ی عالی همین گروه شغلی باشد", {
        decisionId: "مصوبه‌ی کمیته‌ی عالی گروه",
      });
    }
  }
  return authors;
}

const toData = (d: ProposalValues) => ({
  coreId: d.coreId,
  programId: d.programId,
  kind: d.kind,
  title: normalizeTitle(d.title),
  description: d.description,
  raisedOn: d.raisedOn,
  status: d.status,
  decisionId: d.decisionId,
  note: d.note,
});

export const proposalService: CrudService<ProposalValues, ProposalValues, ProposalDto> = {
  /** `?coreId=` narrows to one core; `?personId=` to one author. */
  async list(_user, query) {
    const coreId = query.get("coreId");
    const personId = query.get("personId");
    const rows = await db.coreProposal.findMany({
      where: { ...(coreId ? { coreId } : {}), ...(personId ? { authors: { some: { personId } } } : {}) },
      include,
      orderBy: { raisedOn: "desc" },
    });
    return rows.map(toDto);
  },
  async get(_user, id) {
    return /^[0-9a-f-]{36}$/i.test(id) ? getDto(id) : null;
  },
  async create(_user, values) {
    const authors = await validate(values);
    const r = await db.coreProposal.create({
      data: { ...toData(values), authors: { create: authors.map((personId) => ({ personId })) } },
    });
    return (await getDto(r.id))!;
  },
  async update(_user, id, values) {
    const before = await db.coreProposal.findUnique({ where: { id }, select: { coreId: true } });
    if (!before) throw notFound();
    if (before.coreId !== values.coreId) throw badRequest("هسته‌ی پیشنهاد عوض نمی‌شود", { coreId: "ثابت" });
    const authors = await validate(values);
    await db.$transaction([
      db.coreProposalAuthor.deleteMany({ where: { proposalId: id } }),
      db.coreProposal.update({
        where: { id },
        data: { ...toData(values), authors: { create: authors.map((personId) => ({ personId })) } },
      }),
    ]);
    return (await getDto(id))!;
  },
  async remove(_user, id) {
    await db.coreProposal.delete({ where: { id } });
  },
};

/** Members (open or past) of a core as author options. */
export async function memberOptions(coreId: string): Promise<SelectOption[]> {
  const rows = await db.coreMembership.findMany({
    where: { coreId },
    distinct: ["personId"],
    select: { personId: true, status: true, person: { select: { firstName: true, lastName: true } } },
    orderBy: [{ person: { lastName: "asc" } }],
  });
  return rows.map((m) => ({
    value: m.personId,
    label: `${fullName(m.person)}${m.status === "ended" ? " (عضو پیشین)" : ""}`,
  }));
}

/** Programs of a core as options. */
export async function programOptions(coreId: string): Promise<SelectOption[]> {
  const rows = await db.coreProgram.findMany({
    where: { coreId },
    orderBy: { heldOn: "desc" },
    select: { id: true, title: true },
  });
  return rows.map((p) => ({ value: p.id, label: p.title }));
}
