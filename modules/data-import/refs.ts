import "server-only";
import { db } from "@/lib/db";
import { badRequest } from "@/lib/errors";
import { searchKey } from "@/lib/normalize";

/**
 * Name → record lookups of the importers, folded with `searchKey`. Records the check pass plans
 * to create are added with a placeholder id, so later sheets of the same file can refer to them.
 */
export class Lookup<V> {
  private readonly map = new Map<string, V>();
  constructor(
    public what: string,
    entries: [string, V][] = [],
  ) {
    for (const [k, v] of entries) this.set(k, v);
  }
  set(name: string, v: V) {
    this.map.set(searchKey(name), v);
  }
  find(name: string): V | undefined {
    return name ? this.map.get(searchKey(name)) : undefined;
  }
  /** Required reference: throws a row error naming the missing value. */
  get(name: string): V {
    const v = this.find(name);
    if (v === undefined) throw badRequest(`${this.what} «${name}» پیدا نشد`);
    return v;
  }
  /** Optional reference: "" → null, unknown → error. */
  maybe(name: string): V | null {
    return name ? this.get(name) : null;
  }
}

export const ROOT_NAME = "بنیاد مستضعفان انقلاب اسلامی";
/** «انرژی گستر سینا / ایران تایر» — the unit path without the root, as the templates write it. */
export const pathKey = (parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(" / ");
export const splitPath = (path: string) => {
  const parts = path.split("/").map((p) => p.trim()).filter(Boolean);
  return parts.length > 1 && searchKey(parts[0]!) === searchKey(ROOT_NAME) ? parts.slice(1) : parts;
};

export type UnitRef = { id: string; kind: string };

/** Every unit by its path (root itself by its name), placeholders included. */
export async function unitLookup(): Promise<Lookup<UnitRef>> {
  const rows = await db.orgUnit.findMany({ select: { id: true, parentId: true, name: true, kind: true } });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const path = (id: string): string[] => {
    const parts: string[] = [];
    for (let u = byId.get(id); u; u = u.parentId ? byId.get(u.parentId) : undefined) parts.unshift(u.name);
    return parts;
  };
  const units = new Lookup<UnitRef>("واحد سازمانی");
  for (const r of rows) {
    const p = path(r.id);
    const ref = { id: r.id, kind: r.kind };
    units.set(p.length > 1 && searchKey(p[0]!) === searchKey(ROOT_NAME) ? pathKey(p.slice(1)) : pathKey(p), ref);
    if (p.length > 1) units.set(pathKey(p), ref); // also with the root written out
  }
  return units;
}

export const namedLookup = <T extends { name: string }>(what: string, rows: T[]) =>
  new Lookup<T>(what, rows.map((r) => [r.name, r]));

export const families = async () =>
  namedLookup("گروه شغلی", await db.jobFamily.findMany({ select: { id: true, name: true } }));
export const entryPaths = async () =>
  namedLookup("نحوه‌ی ورود به مرکز", await db.assignmentEntryPath.findMany({ select: { id: true, name: true } }));
export const competencies = async () =>
  namedLookup("شایستگی", await db.competency.findMany({ select: { id: true, name: true, scoring: true } }));

export type VocabRef = { id: string; name: string; parentId: string | null };
/** Person-vocabulary items of every kind (active and inactive). */
export async function vocabularies() {
  const rows = await db.personVocabularyItem.findMany({ select: { id: true, kind: true, name: true, parentId: true } });
  const out = new Map<string, Lookup<VocabRef>>();
  for (const r of rows) {
    if (!out.has(r.kind)) out.set(r.kind, new Lookup<VocabRef>(""));
    out.get(r.kind)!.set(r.name, r);
  }
  return (kind: string, label: string) => {
    if (!out.has(kind)) out.set(kind, new Lookup<VocabRef>(label));
    const l = out.get(kind)!;
    l.what = label;
    return l;
  };
}

/** People by national id (the identity of a person in the templates). */
export async function peopleByNationalId() {
  const rows = await db.personProfile.findMany({
    where: { nationalId: { not: null } },
    select: { id: true, nationalId: true, firstName: true, lastName: true },
  });
  return new Lookup("فردی با کد ملی", rows.map((p) => [p.nationalId!, p]));
}

/** A fresh placeholder id for a record the check pass would create. */
export const placeholderId = () => crypto.randomUUID();
