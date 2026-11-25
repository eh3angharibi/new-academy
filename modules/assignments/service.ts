import "server-only";
import { syncAssignmentEvents } from "@/modules/person-events/service";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { addDays, isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import { assertEntryPath } from "@/modules/entry-paths/service";
import { isManagerialLevel, managementLevelLabel } from "@/modules/job-titles/levels";
import { orgUnitPaths } from "@/modules/org-units/service";
import { maxConcurrent, periodStatus, periodsOverlap } from "./constants";
import type { AssignablePost, AssignmentDto, AssignmentValues } from "./schema";

registerTableLabels({ person_job_assignments: "اتصال فرد و شغل" });

const include = {
  person: { select: { firstName: true, lastName: true, nationalId: true, rowNo: true } },
  workPost: {
    select: {
      orgUnitId: true,
      isTarget: true,
      jobTitle: { select: { name: true, level: true, family: { select: { name: true } } } },
    },
  },
  entryPath: { select: { name: true } },
} as const;
type Row = Prisma.PersonJobAssignmentGetPayload<{ include: typeof include }>;

const placeLabel = (path: string[]) => (path.length > 2 ? path.slice(1) : path).join(" / ");

function toDto(r: Row, paths: Map<string, string[]>, today: string): AssignmentDto {
  const path = paths.get(r.workPost.orgUnitId) ?? [];
  const title = r.workPost.jobTitle;
  return {
    id: r.id,
    personId: r.personId,
    personName: fullName(r.person),
    personNationalId: r.person.nationalId,
    personRowNo: r.person.rowNo,
    workPostId: r.workPostId,
    postLabel: `${title.name} — ${placeLabel(path)}`,
    jobTitleName: title.name,
    familyName: title.family.name,
    level: title.level,
    levelLabel: managementLevelLabel(title.level),
    managerial: isManagerialLevel(title.level),
    orgUnitId: r.workPost.orgUnitId,
    orgUnitPath: path,
    isTarget: r.workPost.isTarget,
    entryPathId: r.entryPathId,
    entryPathName: r.entryPath?.name ?? null,
    isPrimary: r.isPrimary,
    effectiveFrom: isoDate(r.effectiveFrom)!,
    effectiveTo: isoDate(r.effectiveTo),
    status: periodStatus(isoDate(r.effectiveFrom)!, isoDate(r.effectiveTo), today),
    centerApproved: r.centerApproved,
    needsApproval: r.workPost.isTarget && !r.centerApproved,
    notes: r.notes,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

const period = (a: { effectiveFrom: Date; effectiveTo: Date | null }) => ({
  from: isoDate(a.effectiveFrom)!,
  to: isoDate(a.effectiveTo),
});

/**
 * Checks a new/edited assignment. On create, an open-ended primary seat of the same person that
 * started earlier is ended the day before (a transfer or promotion); its id is returned.
 */
async function validate(d: AssignmentValues, currentId?: string): Promise<{ closeId?: string }> {
  const person = await db.personProfile.findUnique({ where: { id: d.personId }, select: { id: true } });
  if (!person) throw badRequest("فرد انتخاب‌شده معتبر نیست", { personId: "فرد یافت نشد" });
  const post = await db.workPost.findUnique({ where: { id: d.workPostId }, include: { jobTitle: true } });
  if (!post) throw badRequest("پست انتخاب‌شده معتبر نیست", { workPostId: "پست یافت نشد" });
  await assertEntryPath(d.entryPathId, "entryPathId", {
    familyId: post.jobTitle.familyId,
    level: post.jobTitle.level,
  });
  const current = currentId ? await db.personJobAssignment.findUnique({ where: { id: currentId } }) : null;
  if (!post.isActive && current?.workPostId !== post.id) {
    throw badRequest("این پست غیرفعال است", { workPostId: "پست غیرفعال قابل انتصاب نیست" });
  }

  const mine = { from: isoDate(d.effectiveFrom)!, to: isoDate(d.effectiveTo) };
  const others = (
    await db.personJobAssignment.findMany({
      where: {
        OR: [{ personId: d.personId }, { workPostId: d.workPostId }],
        ...(currentId ? { id: { not: currentId } } : {}),
      },
      include: { workPost: { include: { jobTitle: true } } },
    })
  ).map((a) => ({ ...a, period: period(a) }));

  // A primary seat replaces the person's open-ended primary seat (create only).
  let closeId: string | undefined;
  if (d.isPrimary) {
    const clashing = others.filter(
      (a) => a.personId === d.personId && a.isPrimary && periodsOverlap(a.period, mine),
    );
    const open = clashing.length === 1 && !currentId ? clashing[0] : undefined;
    if (open && open.period.to === null && open.period.from < mine.from) {
      closeId = open.id;
      open.period = { from: open.period.from, to: isoDate(addDays(d.effectiveFrom, -1)) };
    } else if (clashing.length) {
      throw conflict(
        `این فرد در همین بازه سمت اصلی دیگری دارد («${clashing[0]!.workPost.jobTitle.name}»)؛ تاریخ‌ها را اصلاح کنید یا آن را سمت غیراصلی ثبت کنید`,
        { effectiveFrom: "با سمت اصلی دیگر این فرد هم‌پوشانی دارد" },
      );
    }
  }

  if (
    others.some(
      (a) => a.personId === d.personId && a.workPostId === d.workPostId && periodsOverlap(a.period, mine),
    )
  ) {
    throw conflict("این فرد در همین بازه روی همین پست ثبت شده است", {
      workPostId: "انتصاب تکراری در همین بازه",
    });
  }

  const sharing = others
    .filter((a) => a.workPostId === d.workPostId && a.personId !== d.personId)
    .map((a) => a.period);
  if (maxConcurrent(sharing, mine) >= post.capacity) {
    throw conflict(
      `ظرفیت پست «${post.jobTitle.name}» (${new Intl.NumberFormat("fa-IR").format(post.capacity)} نفر) در این بازه پر است`,
      { workPostId: "ظرفیت این پست پر است" },
    );
  }
  return { closeId };
}

const toData = (d: AssignmentValues) => ({ ...d, notes: d.notes?.trim() || null });

async function getDto(id: string) {
  const r = await db.personJobAssignment.findUnique({ where: { id }, include });
  return r ? toDto(r, await orgUnitPaths(), isoDate(todayDate())!) : null;
}

export const assignmentService: CrudService<AssignmentValues, AssignmentValues, AssignmentDto> = {
  /** `?personId=`, `?workPostId=`, `?entryPathId=`, `?status=current|future|ended` filter the list. */
  async list(_user, query) {
    const personId = query.get("personId");
    const workPostId = query.get("workPostId");
    const entryPathId = query.get("entryPathId");
    const [rows, paths] = await Promise.all([
      db.personJobAssignment.findMany({
        where: {
          ...(personId ? { personId } : {}),
          ...(workPostId ? { workPostId } : {}),
          ...(entryPathId ? { entryPathId } : {}),
        },
        include,
        orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }],
      }),
      orgUnitPaths(),
    ]);
    const today = isoDate(todayDate())!;
    const status = query.get("status");
    return rows.map((r) => toDto(r, paths, today)).filter((a) => !status || a.status === status);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getDto(id);
  },

  async create(user, data) {
    const values = toData(data);
    const { closeId } = await validate(values);
    const row = await db.$transaction(async (tx) => {
      if (closeId) {
        await tx.personJobAssignment.update({
          where: { id: closeId },
          data: { effectiveTo: addDays(values.effectiveFrom, -1) },
        });
      }
      return tx.personJobAssignment.create({ data: values });
    });
    // Report card (D-812): the new seat and, when it closed the previous one, that seat's end.
    await syncAssignmentEvents(row.id, user.id);
    if (closeId) await syncAssignmentEvents(closeId, user.id);
    return (await getDto(row.id))!;
  },

  async update(user, id, data) {
    if (!(await db.personJobAssignment.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const values = toData(data);
    await validate(values, id);
    await db.personJobAssignment.update({ where: { id }, data: values });
    await syncAssignmentEvents(id, user.id);
    return (await getDto(id))!;
  },

  async remove(user, id) {
    await db.personJobAssignment.delete({ where: { id } });
    await syncAssignmentEvents(id, user.id);
  },
};

/** Current primary seat of each person (or of the given people), for «سمت فعلی». */
export async function currentSeats(personIds?: string[]) {
  const today = todayDate();
  const rows = await db.personJobAssignment.findMany({
    where: {
      ...(personIds ? { personId: { in: personIds } } : {}),
      effectiveFrom: { lte: today },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: today } }],
    },
    include: { workPost: { include: { jobTitle: true } }, entryPath: true },
    orderBy: [{ isPrimary: "desc" }, { effectiveFrom: "desc" }],
  });
  const out = new Map<
    string,
    {
      jobTitleName: string;
      workPostId: string;
      entryPathName: string | null;
      familyId: string;
      level: number;
      orgUnitId: string;
    }
  >();
  for (const r of rows) {
    if (!out.has(r.personId)) {
      out.set(r.personId, {
        jobTitleName: r.workPost.jobTitle.name,
        workPostId: r.workPostId,
        entryPathName: r.entryPath?.name ?? null,
        familyId: r.workPost.jobTitle.familyId,
        level: r.workPost.jobTitle.level,
        orgUnitId: r.workPost.orgUnitId,
      });
    }
  }
  return out;
}

/** People currently on each post (or the given posts), for occupancy. */
export async function postOccupants(postIds?: string[]) {
  const today = todayDate();
  const rows = await db.personJobAssignment.findMany({
    where: {
      ...(postIds ? { workPostId: { in: postIds } } : {}),
      effectiveFrom: { lte: today },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: today } }],
    },
    include: { person: { select: { firstName: true, lastName: true } } },
  });
  const out = new Map<string, string[]>();
  for (const r of rows) {
    if (!out.has(r.workPostId)) out.set(r.workPostId, []);
    out.get(r.workPostId)!.push(fullName(r.person));
  }
  return out;
}

/** Posts directly in one unit with what each seat requires and how full it is today. */
export async function assignablePosts(orgUnitId: string): Promise<AssignablePost[]> {
  const posts = await db.workPost.findMany({
    where: { orgUnitId },
    include: { jobTitle: { include: { family: true } } },
    orderBy: [{ sortOrder: "asc" }, { jobTitle: { level: "asc" } }, { jobTitle: { name: "asc" } }],
  });
  const occupants = await postOccupants(posts.map((p) => p.id));
  return posts.map((p) => {
    const occupied = occupants.get(p.id)?.length ?? 0;
    const t = p.jobTitle;
    return {
      id: p.id,
      label: `${t.name} (${new Intl.NumberFormat("fa-IR").format(occupied)} از ${new Intl.NumberFormat("fa-IR").format(p.capacity)})${p.isActive ? "" : " — غیرفعال"}`,
      jobTitleName: t.name,
      familyId: t.familyId,
      familyName: t.family.name,
      level: t.level,
      levelLabel: managementLevelLabel(t.level),
      managerial: isManagerialLevel(t.level),
      isTarget: p.isTarget,
      isActive: p.isActive,
      capacity: p.capacity,
      occupied,
      requirements: t.requirements,
      minExperienceYears: t.minExperienceYears,
      description: t.description,
    };
  });
}

/** People as pick-list options: «نام — کد ملی». */
export async function personOptions() {
  const rows = await db.personProfile.findMany({
    select: { id: true, firstName: true, lastName: true, nationalId: true, isActive: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  return rows.map((p) => ({
    value: p.id,
    label: `${fullName(p)}${p.nationalId ? ` — ${p.nationalId}` : ""}${p.isActive ? "" : " (غیرفعال)"}`,
  }));
}
