import "server-only";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { fullName } from "@/lib/utils";
import { assignmentStatusOf, periodStatus } from "@/modules/assignments/constants";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { orgUnitPaths } from "@/modules/org-units/service";
import { employmentStatusLabel } from "@/modules/people/constants";

/** One seat of the person, as the person sees it (read-only, D-1708). */
export type MySeat = {
  id: string;
  jobTitle: string;
  family: string;
  levelLabel: string;
  /** Root first, the unit itself last. */
  unitPath: string[];
  entryPath: string | null;
  isPrimary: boolean;
  from: string;
  to: string | null;
  statusLabel: string;
  statusTone: "success" | "info" | "neutral";
};

export type MyJob = {
  fullName: string;
  employmentStatusLabel: string;
  contractType: string | null;
  educationLevel: string | null;
  fieldOfStudy: string | null;
  current: MySeat[];
  history: MySeat[];
};

/** Basic employment data and the seats (current and past) of the person's own record. */
export async function myJob(personId: string): Promise<MyJob | null> {
  const p = await db.personProfile.findUnique({
    where: { id: personId },
    select: {
      firstName: true,
      lastName: true,
      employmentStatus: true,
      contractType: { select: { name: true } },
      educationLevel: { select: { name: true } },
      fieldOfStudy: { select: { name: true } },
      assignments: {
        include: { workPost: { include: { jobTitle: { include: { family: true } } } }, entryPath: true },
        orderBy: [{ effectiveFrom: "desc" }],
      },
    },
  });
  if (!p) return null;
  const today = isoDate(todayDate())!;
  const paths = p.assignments.length ? await orgUnitPaths() : new Map<string, string[]>();
  const seats = p.assignments.map((a): MySeat => {
    const from = isoDate(a.effectiveFrom)!;
    const to = isoDate(a.effectiveTo);
    const s = assignmentStatusOf(periodStatus(from, to, today));
    const t = a.workPost.jobTitle;
    return {
      id: a.id,
      jobTitle: t.name,
      family: t.family.name,
      levelLabel: managementLevelLabel(t.level),
      unitPath: paths.get(a.workPost.orgUnitId) ?? [],
      entryPath: a.entryPath?.name ?? null,
      isPrimary: a.isPrimary,
      from,
      to,
      statusLabel: s.label,
      statusTone: s.tone,
    };
  });
  return {
    fullName: fullName(p),
    employmentStatusLabel: employmentStatusLabel(p.employmentStatus),
    contractType: p.contractType?.name ?? null,
    educationLevel: p.educationLevel?.name ?? null,
    fieldOfStudy: p.fieldOfStudy?.name ?? null,
    current: seats
      .filter((s) => s.statusTone === "success")
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)),
    history: seats.filter((s) => s.statusTone !== "success"),
  };
}
