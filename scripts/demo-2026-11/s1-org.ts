/**
 * Stage 1 — structure and people: two demo divisions in «مرکز رشد و توسعه مدیریت», demo posts on
 * catalogue job titles (one target post), the eight people and their current seats.
 */
import { adminUser, app } from "../scenario/common";
import { FIN, HR, LID, NOTE, P, PEOPLE, type PersonKey } from "./data";
import { identityOf } from "./identity";

export type Ctx = Record<string, string>;

export async function stage1(ctx: Ctx, log: (s: string) => void) {
  const db = await app();
  const user = await adminUser();
  const { orgUnitSchema } = await import("../../modules/org-units/schema");
  const { orgUnitService } = await import("../../modules/org-units/service");
  const { workPostSchema } = await import("../../modules/work-posts/schema");
  const { workPostService } = await import("../../modules/work-posts/service");
  const { personSchema } = await import("../../modules/people/schema");
  const { personService } = await import("../../modules/people/service");
  const { assignmentSchema } = await import("../../modules/assignments/schema");
  const { assignmentService } = await import("../../modules/assignments/service");

  const company = await db.orgUnit.findFirstOrThrow({ where: { name: "مرکز رشد و توسعه مدیریت", kind: "company" } });
  ctx.company = company.id;
  const unit = async (key: string, name: string) => {
    const r = await orgUnitService.create(user, orgUnitSchema.parse({ parentId: company.id, kind: "division", name, code: `${P}-${key.toUpperCase()}` }));
    await db.orgUnit.update({ where: { id: r.id }, data: { legacyId: `${LID}unit-${key}` } });
    return r.id;
  };
  ctx.unitHr = await unit("hr", `${P} — معاونت منابع انسانی (نمایشی)`);
  ctx.unitFin = await unit("fin", `${P} — معاونت مالی (نمایشی)`);

  // Catalogue titles (read-only references; not one of another scenario's titles).
  const title = async (name: string, family: string) =>
    (await db.jobTitle.findFirstOrThrow({ where: { name, family: { name: family }, isActive: true } })).id;
  const post = async (key: string, orgUnitId: string, titleName: string, family: string, capacity: number, isTarget = false) => {
    const r = await workPostService.create(user, workPostSchema.parse({
      orgUnitId, jobTitleId: await title(titleName, family), capacity, isTarget, code: `${P}-P-${key.toUpperCase()}`,
      notes: isTarget ? `سمت هدف نمایشی — ${NOTE}` : NOTE,
    }));
    await db.workPost.update({ where: { id: r.id }, data: { legacyId: `${LID}post-${key}` } });
    return r.id;
  };
  ctx.postTarget = await post("hr-manager", ctx.unitHr, "مدیر منابع انسانی", HR, 1, true);
  const seats: Record<string, string> = {
    "کارشناس منابع انسانی": await post("hr-expert", ctx.unitHr, "کارشناس منابع انسانی", HR, 6),
    "رئیس امور کارکنان": await post("hr-head", ctx.unitHr, "رئیس امور کارکنان", HR, 2),
    "کارشناس مالی": await post("fin-expert", ctx.unitFin, "کارشناس مالی", FIN, 4),
  };

  // People: names as given + fictitious, seeded identity data (D-1802).
  const places: string[] = [];
  for (const [i, p] of PEOPLE.entries()) {
    const id = await identityOf(p.key, i, p.family === HR ? "hr" : "fin");
    places.push(`${p.first} ${p.last}: ${id.place}`);
    const r = await personService.create(user, personSchema.parse({
      firstName: p.first, lastName: p.last, age: p.age, employmentStatus: "employed",
      tenureNote: `${P} — ${NOTE}؛ کد ملی و موبایل ساختگی‌اند`, ...id.values,
    }));
    await db.personProfile.update({ where: { id: r.id }, data: { legacyId: `${LID}person-${p.key}` } });
    ctx[`person:${p.key}`] = r.id;
    const seat = await assignmentService.create(user, assignmentSchema.parse({
      personId: r.id, workPostId: seats[p.seat], isPrimary: true, effectiveFrom: `${1396 + (i % 5)}/07/01`, notes: NOTE,
    }));
    await db.personJobAssignment.update({ where: { id: seat.id }, data: { legacyId: `${LID}seat-${p.key}` } });
  }
  log(`ساختار: ۲ معاونت نمایشی، ۴ پست (۱ سمت هدف)، ${PEOPLE.length} پرونده با سمت جاری و اطلاعات هویتی ساختگی\n   ${places.join("\n   ")}`);
}

export const personId = (ctx: Ctx, k: PersonKey) => ctx[`person:${k}`]!;
