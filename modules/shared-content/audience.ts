/**
 * Who may see a published content (D-1903). Pure and unit-tested; the server resolves the viewer
 * from the signed-in account's own person record — never from ids sent by the browser.
 *
 * Rule:
 * - «همه» → every account with the content permission (linked to a person record or not);
 * - otherwise the account must be linked to an active person record, and
 *   - a named person, or an active member of a named core, always sees it (direct grants);
 *   - the group filters (units, job families, levels) combine as: within one filter any of the
 *     chosen values is enough (OR); across the filters that were filled in, all must match (AND).
 *     Units match their whole subtree (a holding covers its companies). Group filters use the
 *     person's current primary seat.
 */

export type Audience = {
  all: boolean;
  unitIds: string[];
  familyIds: string[];
  levels: number[];
  personIds: string[];
  coreIds: string[];
};

export type ContentViewer = {
  personId: string | null;
  /** The seat's unit and all units above it. */
  unitIds: ReadonlySet<string>;
  familyId: string | null;
  level: number | null;
  /** Cores the person is an active member of. */
  coreIds: ReadonlySet<string>;
};

export const ANONYMOUS_VIEWER: ContentViewer = {
  personId: null,
  unitIds: new Set(),
  familyId: null,
  level: null,
  coreIds: new Set(),
};

export const hasAudience = (a: Audience) =>
  a.all || [a.unitIds, a.familyIds, a.levels, a.personIds, a.coreIds].some((l) => l.length > 0);

export function canSee(a: Audience, v: ContentViewer): boolean {
  if (a.all) return true;
  if (!v.personId) return false;
  if (a.personIds.includes(v.personId)) return true;
  if (a.coreIds.some((c) => v.coreIds.has(c))) return true;
  const groups: boolean[] = [];
  if (a.unitIds.length) groups.push(a.unitIds.some((u) => v.unitIds.has(u)));
  if (a.familyIds.length) groups.push(!!v.familyId && a.familyIds.includes(v.familyId));
  if (a.levels.length) groups.push(v.level !== null && a.levels.includes(v.level));
  return groups.length > 0 && groups.every(Boolean);
}
