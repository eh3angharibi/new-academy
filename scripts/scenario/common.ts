/**
 * Shared state and helpers of the full TEST scenario (scripts/scenario.ts). App modules are loaded
 * with dynamic `import()` because they are server-only; the runner uses `--conditions=react-server`.
 * Every write goes through the same service + zod schema as the admin form it stands for.
 */
import type { CurrentUser } from "../../lib/auth/session";

/** Marker of everything the scenario creates (legacy_id prefix, «(تستی)» in names). */
export const T = "scn:";
export const TAG = "(تستی)";

export const app = async () => (await import("../../lib/db")).db;

/** The first super admin, shaped like a signed-in user. */
export async function adminUser(): Promise<CurrentUser> {
  const db = await app();
  const u = await db.user.findFirstOrThrow({
    where: { roleSlug: "super_admin", isActive: true },
    orderBy: { createdAt: "asc" },
  });
  return {
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    fullName: `${u.firstName} ${u.lastName}`,
    mobile: u.mobile ?? "",
    role: { slug: "super_admin", name: "مدیر کل", isSuper: true },
    permissions: new Set<string>(),
    panels: [],
  } as CurrentUser;
}

/** Ids handed from one stage to the next. */
export type Ctx = Record<string, string>;

let step = 0;
/** One documented step: «شماره — عنوان» + «فرم: …» + result lines. */
export function say(title: string, form: string, lines: string[] = []) {
  step++;
  console.log(`\n■ ${step}. ${title}`);
  console.log(`   فرم: ${form}`);
  for (const l of lines) console.log(`   • ${l}`);
}
export const stage = (title: string) => console.log(`\n══════ ${title} ══════`);

export const rnd = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** A valid Iranian national id from nine digits (check digit computed). */
export function nationalId(nine: string) {
  const sum = nine.split("").reduce((a, d, i) => a + Number(d) * (10 - i), 0);
  const r = sum % 11;
  return nine + String(r < 2 ? r : 11 - r);
}

/** Recommendation from the final score (the scenario's rule; the centre decides in reality). */
export const recommendationFor = (f: number) =>
  f >= 75 ? "appoint" : f >= 65 ? "conditional" : f >= 50 ? "develop" : "reject";
