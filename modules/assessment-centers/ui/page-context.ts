import "server-only";
import { notFound } from "next/navigation";
import type { SelectOption } from "@/components/ui/select";
import { requirePage } from "@/lib/access";
import type { CurrentUser } from "@/lib/auth/session";
import { personOptions } from "@/modules/assignments/service";
import { candidateService } from "@/modules/assessment-candidates/service";
import { assessmentToolService } from "@/modules/assessment-tools/service";
import { assessorService } from "@/modules/assessors/service";
import { criterionService } from "@/modules/center-reviews/criteria-service";
import type { ReviewDto } from "@/modules/center-reviews/schema";
import { reviewService } from "@/modules/center-reviews/service";
import { entryPathOptions } from "@/modules/entry-paths/service";
import { jobTitleOptions } from "@/modules/job-titles/service";
import { orgUnitOptions } from "@/modules/org-units/service";
import { RATING_ROLES } from "../kinds";
import type { CenterDto } from "../schema";
import { centerService } from "../service";

export const acPage = () => requirePage({ permission: "admin.assessment_center" });

/** Access check + one record of a service (404 when missing). */
async function itemPage<T>(get: (user: CurrentUser, id: string) => Promise<T | null>, id: string) {
  const user = await acPage();
  const item = await get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}

export const centerItemPage = (id: string) => itemPage(centerService.get, id);
export const assessorItemPage = (id: string) => itemPage(assessorService.get, id);
export const toolItemPage = (id: string) => itemPage(assessmentToolService.get, id);
export const criterionItemPage = (id: string) => itemPage(criterionService.get, id);

/** The centre in the URL and one of its candidates (404 when it belongs to another centre). */
export async function candidateItemPage(centerId: string, candidateId: string) {
  const { user, item: center } = await centerItemPage(centerId);
  const candidate = await candidateService.get(user, candidateId).catch(() => null);
  if (!candidate || candidate.center.id !== center.id) notFound();
  return { user, center, candidate };
}

/** The centre in the URL and one of its quality reviews. */
export async function reviewItemPage(centerId: string, reviewId: string) {
  const { user, item: center } = await centerItemPage(centerId);
  const review = await reviewService.get(user, reviewId).catch(() => null);
  if (!review || review.centerId !== center.id) notFound();
  return { user, center, review };
}

/** Assessment entry paths for the centre form. */
export async function centerEntryPaths(keepId?: string): Promise<SelectOption[]> {
  return (await entryPathOptions([keepId], "assessment")).map((p) => ({ value: p.value, label: p.label }));
}

/** Options of the candidate form: people, titles, units and the centre's rating assessors. */
export async function candidateFormOptions(center: CenterDto, keepTitleId?: string) {
  const [people, jobTitles, units] = await Promise.all([
    personOptions(),
    jobTitleOptions(keepTitleId),
    orgUnitOptions(),
  ]);
  const assessors = center.team
    .filter((t) => RATING_ROLES.includes(t.role))
    .map((t) => ({ value: t.assessorId, label: `${t.fullName} — ${t.roleLabel}` }));
  return { people, jobTitles, units, assessors };
}

/** What the quality form needs: criteria (active + answered), team, candidates, tools. */
export async function reviewFormContext(user: CurrentUser, center: CenterDto, item?: ReviewDto) {
  const answered = new Set(item?.scores.map((s) => s.criterionId) ?? []);
  const [all, candidates] = await Promise.all([
    criterionService.list(user, new URLSearchParams()),
    candidateService.list(user, new URLSearchParams({ centerId: center.id })),
  ]);
  return {
    criteria: all.filter((c) => c.isActive || answered.has(c.id)),
    assessors: center.team.map((t) => ({ value: t.assessorId, label: `${t.fullName} — ${t.roleLabel}` })),
    candidates: candidates.map((c) => ({ value: c.id, label: c.person.fullName })),
    tools: center.exercises.map((e) => ({ value: e.toolId, label: e.toolName })),
  };
}
