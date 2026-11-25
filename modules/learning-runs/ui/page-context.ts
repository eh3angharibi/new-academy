import "server-only";
import { notFound } from "next/navigation";
import type { SelectOption } from "@/components/ui/select";
import { personOptions } from "@/modules/assignments/service";
import { entryPathOptions } from "@/modules/entry-paths/service";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { planItemOptions } from "@/modules/learning-plans/service";
import { getEnrollment, listEnrollments } from "../enrollments";
import { courseOptionsForRuns, getRunDto } from "../service";

/** Access check + the run (404 when missing). */
export async function runItemPage(id: string) {
  const user = await learningPage();
  const item = await getRunDto(id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}

/** The run in the URL with its participants. */
export async function runWithEnrollments(id: string) {
  const ctx = await runItemPage(id);
  return { ...ctx, enrollments: await listEnrollments(ctx.item.id) };
}

/** The run in the URL and one of its enrollments (404 when it belongs to another run). */
export async function enrollmentItemPage(runId: string, enrollmentId: string) {
  const { item: run } = await runItemPage(runId);
  const enrollment = await getEnrollment(enrollmentId).catch(() => null);
  if (!enrollment || enrollment.runId !== run.id) notFound();
  return { run, enrollment };
}

/** Courses, learning entry paths and open plan rows for the run form. */
export async function runFormOptions(keep?: {
  courseId?: string;
  entryPathId?: string | null;
  planItemId?: string | null;
}) {
  const [courses, paths, planItems] = await Promise.all([
    courseOptionsForRuns(keep?.courseId),
    entryPathOptions([keep?.entryPathId], "learning"),
    planItemOptions(undefined, keep?.planItemId),
  ]);
  const entryPaths: SelectOption[] = paths.map((p) => ({ value: p.value, label: p.label }));
  return { courses, entryPaths, planItems };
}

/** People not yet in the run, for the bulk enrolment form. */
export async function enrollOptions(enrolledIds: string[]) {
  const have = new Set(enrolledIds);
  return (await personOptions()).filter((p) => !have.has(p.value));
}
