import "server-only";
import { logAdminChange } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { fullName } from "@/lib/utils";
import type { PersonAccountDto } from "./schema";

const RESOURCE = "person_account";

/**
 * The person record an account opens in the personal panel (D-1701), or null. Always resolved
 * from the stored link of the signed-in account — never from an id sent by the browser.
 */
export async function ownPersonId(userId: string): Promise<string | null> {
  const p = await db.personProfile.findUnique({ where: { userId }, select: { id: true, isActive: true } });
  return p?.isActive ? p.id : null;
}

/**
 * Links an account to its person record after a successful sign-in or registration (D-1703):
 * only when the account has no link yet, exactly ONE active record carries the same mobile,
 * that record has no account, and the national ids (when both are known) agree. Anything else
 * (no match, several matches, a record already linked) links nothing and reveals nothing.
 * Never throws — a failure here must not block the sign-in.
 */
export async function autoLinkPerson(user: { id: string; mobile: string; nationalId: string | null }) {
  try {
    if (await db.personProfile.findUnique({ where: { userId: user.id }, select: { id: true } })) return;
    const matches = await db.personProfile.findMany({
      where: { mobile: user.mobile, isActive: true },
      select: { id: true, userId: true, nationalId: true, firstName: true, lastName: true },
      take: 2,
    });
    if (matches.length !== 1) return;
    const p = matches[0]!;
    if (p.userId) return;
    if (user.nationalId && p.nationalId && user.nationalId !== p.nationalId) return;
    // Conditional update: a concurrent link of the same record or account changes nothing.
    const { count } = await db.personProfile.updateMany({
      where: { id: p.id, userId: null },
      data: { userId: user.id },
    });
    if (!count) return;
    await logAdminChange({
      actor: { id: user.id },
      action: "update",
      resource: RESOURCE,
      resourceId: p.id,
      summary: `اتصال خودکار حساب به پرونده‌ی «${fullName(p)}» (تطبیق یکتای موبایل)`,
      metadata: { userId: { from: null, to: user.id }, method: "auto_mobile" },
    });
  } catch (e) {
    logger.error("person_account.auto_link_failed", e);
  }
}

/** The account linked to a person record (admin view). */
export async function personAccount(personId: string): Promise<PersonAccountDto | null> {
  const p = await db.personProfile.findUnique({
    where: { id: personId },
    select: { user: { include: { role: { select: { name: true } } } } },
  });
  const u = p?.user;
  return u
    ? { userId: u.id, fullName: fullName(u), mobile: u.mobile, roleName: u.role.name, isActive: u.isActive }
    : null;
}

/** Links a person record to the account with this mobile (admin, D-1704). */
export async function linkAccount(personId: string, mobile: string, actor: CurrentUser) {
  const person = await db.personProfile.findUnique({ where: { id: personId } });
  if (!person) throw notFound("فرد یافت نشد");
  const user = await db.user.findUnique({
    where: { mobile },
    select: { id: true, firstName: true, lastName: true },
  });
  if (!user) throw badRequest("حساب کاربری با این شماره موبایل یافت نشد", { mobile: "حساب یافت نشد" });
  if (person.userId === user.id) return personAccount(personId);
  const other = await db.personProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (other) {
    throw conflict("این حساب به پرونده‌ی فرد دیگری متصل است؛ ابتدا آن اتصال را قطع کنید", {
      mobile: "متصل به فرد دیگر",
    });
  }
  const { count } = await db.personProfile.updateMany({
    where: { id: personId, userId: person.userId },
    data: { userId: user.id },
  });
  if (!count) throw conflict("اتصال این پرونده هم‌زمان تغییر کرد؛ صفحه را تازه کنید");
  await logAdminChange({
    actor,
    action: "update",
    resource: RESOURCE,
    resourceId: personId,
    summary: `${person.userId ? "تغییر" : "اتصال"} حساب پرونده‌ی «${fullName(person)}» به «${fullName(user)}»`,
    metadata: { userId: { from: person.userId, to: user.id }, method: "manual" },
  });
  return personAccount(personId);
}

/** Removes the account link of a person record (admin, D-1704). */
export async function unlinkAccount(personId: string, actor: CurrentUser) {
  const person = await db.personProfile.findUnique({ where: { id: personId } });
  if (!person) throw notFound("فرد یافت نشد");
  if (!person.userId) return;
  await db.personProfile.update({ where: { id: personId }, data: { userId: null } });
  await logAdminChange({
    actor,
    action: "update",
    resource: RESOURCE,
    resourceId: personId,
    summary: `قطع اتصال حساب از پرونده‌ی «${fullName(person)}»`,
    metadata: { userId: { from: person.userId, to: null }, method: "manual" },
  });
}
