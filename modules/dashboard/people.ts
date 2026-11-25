import "server-only";
import { foldShare, type SharePart } from "@/components/charts/share";
import { todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { currentSeats } from "@/modules/assignments/service";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import { topHoldings } from "@/modules/org-units/service";
import { POPULATION_STATUSES } from "@/modules/learning-plans/population";
import { employmentStatusLabel } from "@/modules/people/constants";

export type Ranked = { label: string; value: number }[];

/** Vocabulary ids → share parts with the item names (missing = «نامشخص»). */
async function vocabShare(rows: { id: string | null; n: number }[]): Promise<SharePart[]> {
  const ids = rows.map((r) => r.id).filter((x): x is string => !!x);
  const names = new Map(
    (
      await db.personVocabularyItem.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
    ).map((v) => [v.id, v.name]),
  );
  return foldShare(
    rows.map((r) => ({
      key: r.id ?? "__none",
      label: r.id ? (names.get(r.id) ?? "نامشخص") : "نامشخص",
      value: r.n,
    })),
  );
}

const AGE_BANDS = [
  { max: 29, label: "زیر ۳۰" },
  { max: 34, label: "۳۰–۳۴" },
  { max: 39, label: "۳۵–۳۹" },
  { max: 44, label: "۴۰–۴۴" },
  { max: 49, label: "۴۵–۴۹" },
  { max: 54, label: "۵۰–۵۴" },
  { max: Infinity, label: "۵۵ به بالا" },
];

export type PeopleSection = {
  byHolding: Ranked;
  ageBands: Ranked;
  unknownAge: number;
  education: SharePart[];
  gender: SharePart[];
  employment: SharePart[];
};

/** Workforce shape: active population by holding, age, education, gender; all profiles by employment status. */
export async function peopleSection(): Promise<PeopleSection> {
  const where = { isActive: true, employmentStatus: { in: POPULATION_STATUSES } };
  const [people, seats, holdings, edu, gender, employment] = await Promise.all([
    db.personProfile.findMany({ where, select: { id: true, age: true } }),
    currentSeats(),
    topHoldings(),
    db.personProfile.groupBy({ by: ["educationLevelId"], where, _count: { _all: true } }),
    db.personProfile.groupBy({ by: ["genderId"], where, _count: { _all: true } }),
    db.personProfile.groupBy({ by: ["employmentStatus"], where: { isActive: true }, _count: { _all: true } }),
  ]);

  const holdingCount = new Map<string, number>();
  for (const p of people) {
    const seat = seats.get(p.id);
    const name = seat ? (holdings.get(seat.orgUnitId)?.name ?? "بدون هلدینگ") : "بدون سمت";
    holdingCount.set(name, (holdingCount.get(name) ?? 0) + 1);
  }
  const byHolding = [...holdingCount]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  const bands = AGE_BANDS.map((b) => ({ label: b.label, value: 0 }));
  let unknownAge = 0;
  for (const p of people) {
    if (!p.age) unknownAge++;
    else bands[AGE_BANDS.findIndex((b) => p.age! <= b.max)]!.value++;
  }

  return {
    byHolding,
    ageBands: bands,
    unknownAge,
    education: await vocabShare(edu.map((r) => ({ id: r.educationLevelId, n: r._count._all }))),
    gender: await vocabShare(gender.map((r) => ({ id: r.genderId, n: r._count._all }))),
    employment: foldShare(
      employment.map((r) => ({
        key: r.employmentStatus,
        label: employmentStatusLabel(r.employmentStatus),
        value: r._count._all,
      })),
    ),
  };
}

export type PostsSection = { levels: { label: string; capacity: number; filled: number }[] };

/** Capacity vs filled seats of active posts per management level. */
export async function postsSection(): Promise<PostsSection> {
  const today = todayDate();
  const [posts, seats] = await Promise.all([
    db.workPost.findMany({
      where: { isActive: true },
      select: { id: true, capacity: true, jobTitle: { select: { level: true } } },
    }),
    db.personJobAssignment.groupBy({
      by: ["workPostId"],
      where: { effectiveFrom: { lte: today }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: today } }] },
      _count: { _all: true },
    }),
  ]);
  const taken = new Map(seats.map((s) => [s.workPostId, s._count._all]));
  const levels = MANAGEMENT_LEVELS.map((l) => ({ value: l.value, label: l.label, capacity: 0, filled: 0 }));
  for (const p of posts) {
    const row = levels.find((l) => l.value === p.jobTitle.level);
    if (!row) continue;
    row.capacity += p.capacity;
    row.filled += Math.min(p.capacity, taken.get(p.id) ?? 0);
  }
  return { levels: levels.map(({ label, capacity, filled }) => ({ label, capacity, filled })) };
}
