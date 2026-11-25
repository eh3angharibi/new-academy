import "server-only";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/access";
import { maxUploadBytes } from "@/lib/uploads";
import { competencyPicks } from "@/modules/competency-models/ui/page-context";
import { jobFamilyOptions } from "@/modules/job-families/service";
import type { LearningCourseDto } from "../schema";
import { learningCourseService } from "../service";

export const learningPage = () => requirePage({ permission: "admin.learning_development" });

/** Access check + the course (404 when missing). */
export async function courseItemPage(id: string) {
  const user = await learningPage();
  const item = await learningCourseService.get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}

/** Everything the course form needs: job families, competencies and the upload size limit. */
export async function courseFormOptions(c?: LearningCourseDto) {
  const [families, picks] = await Promise.all([
    jobFamilyOptions(c?.families.map((f) => f.id)),
    competencyPicks(c?.competencies.map((x) => x.competencyId) ?? []),
  ]);
  return { families, picks, maxBytes: maxUploadBytes() };
}
