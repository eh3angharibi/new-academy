import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, notFound } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { attendeeStatusOf, programKindOf, programStatusOf, type AttendeeStatus } from "./kinds";
import type { AttendanceValues, ProgramDto, ProgramValues } from "./schema";

const include = {
  core: { select: { title: true } },
  attendees: {
    include: { person: { select: { firstName: true, lastName: true } } },
    orderBy: [{ person: { lastName: "asc" } }, { person: { firstName: "asc" } }],
  },
  _count: { select: { proposals: true } },
} as const satisfies Prisma.CoreProgramInclude;
type Row = Prisma.CoreProgramGetPayload<{ include: typeof include }>;

function toDto(r: Row): ProgramDto {
  const attendees = r.attendees.map((a) => ({
    personId: a.personId,
    fullName: fullName(a.person),
    status: a.status as AttendeeStatus,
  }));
  return {
    id: r.id,
    coreId: r.coreId,
    coreTitle: r.core.title,
    kind: r.kind as ProgramDto["kind"],
    kindLabel: programKindOf(r.kind).label,
    title: r.title,
    heldOn: isoDate(r.heldOn)!,
    hours: r.hours === null ? null : Number(r.hours),
    venue: r.venue,
    description: r.description,
    status: r.status as ProgramDto["status"],
    statusLabel: programStatusOf(r.status).label,
    outcomes: r.outcomes,
    attendees,
    counts: { invited: attendees.length, present: attendees.filter((a) => a.status === "present").length },
    proposals: r._count.proposals,
  };
}

const getDto = async (id: string) => {
  const r = await db.coreProgram.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

async function assertCore(coreId: string) {
  if (!(await db.expertCore.findUnique({ where: { id: coreId }, select: { id: true } }))) {
    throw badRequest("هسته‌ی انتخاب‌شده معتبر نیست", { coreId: "نامعتبر" });
  }
}

const toData = (d: ProgramValues) => ({
  coreId: d.coreId,
  kind: d.kind,
  title: normalizeTitle(d.title),
  heldOn: d.heldOn,
  hours: d.hours,
  venue: d.venue,
  description: d.description,
  status: d.status,
  outcomes: d.outcomes,
});

export const programService: CrudService<ProgramValues, ProgramValues, ProgramDto> = {
  /** `?coreId=` narrows to one core. */
  async list(_user, query) {
    const coreId = query.get("coreId");
    const rows = await db.coreProgram.findMany({
      where: coreId ? { coreId } : {},
      include,
      orderBy: { heldOn: "desc" },
    });
    return rows.map(toDto);
  },
  async get(_user, id) {
    return /^[0-9a-f-]{36}$/i.test(id) ? getDto(id) : null;
  },
  async create(_user, values) {
    await assertCore(values.coreId);
    const members = values.inviteMembers
      ? await db.coreMembership.findMany({
          where: { coreId: values.coreId, status: "active" },
          select: { personId: true },
        })
      : [];
    const r = await db.coreProgram.create({
      data: {
        ...toData(values),
        attendees: { create: members.map((m) => ({ personId: m.personId, status: "invited" })) },
      },
    });
    return (await getDto(r.id))!;
  },
  async update(_user, id, values) {
    const before = await db.coreProgram.findUnique({ where: { id }, select: { coreId: true } });
    if (!before) throw notFound();
    if (before.coreId !== values.coreId) throw badRequest("هسته‌ی برنامه عوض نمی‌شود", { coreId: "ثابت" });
    await db.coreProgram.update({ where: { id }, data: toData(values) });
    return (await getDto(id))!;
  },
  async remove(_user, id) {
    await db.coreProgram.delete({ where: { id } });
  },
};

/**
 * Saves invitations and attendance (D-1014): one cell per member; «—» removes the person from the
 * program. Only people with a membership in the program's core (open or past) are accepted.
 */
export async function saveAttendance(programId: string, v: AttendanceValues) {
  const p = await db.coreProgram.findUnique({
    where: { id: programId },
    select: { coreId: true, status: true },
  });
  if (!p) throw notFound();
  const marked = v.cells.filter((c) => c.status === "present" || c.status === "absent");
  if (marked.length && p.status === "planned") {
    throw badRequest(
      "حضور یا غیبت فقط برای برنامه‌ی برگزارشده ثبت می‌شود؛ ابتدا وضعیت برنامه را «برگزارشده» کنید",
    );
  }
  const members = new Set(
    (await db.coreMembership.findMany({ where: { coreId: p.coreId }, select: { personId: true } })).map(
      (m) => m.personId,
    ),
  );
  const foreign = v.cells.find((c) => c.status && !members.has(c.personId));
  if (foreign) throw badRequest("فقط اعضای هسته به برنامه دعوت می‌شوند");
  await db.$transaction([
    db.coreProgramAttendee.deleteMany({
      where: { programId, personId: { in: v.cells.filter((c) => !c.status).map((c) => c.personId) } },
    }),
    ...v.cells
      .filter((c) => c.status)
      .map((c) =>
        db.coreProgramAttendee.upsert({
          where: { programId_personId: { programId, personId: c.personId } },
          create: { programId, personId: c.personId, status: c.status },
          update: { status: c.status },
        }),
      ),
  ]);
}

export const attendeeLabel = (s: string) => attendeeStatusOf(s).label;
