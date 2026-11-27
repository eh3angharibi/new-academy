import "server-only";
import { db } from "@/lib/db";
import { candidateStatusOf } from "@/modules/assessment-centers/kinds";
import { competencyCategoryOf } from "@/modules/competencies/categories";
import { levelFor } from "@/modules/rating-scales/levels";
import { defaultScale } from "@/modules/rating-scales/service";

/**
 * «کارنامه‌ی من» — what a person may see of their own assessment results (D-1709):
 * centre, target seat, process status and, once finalized, the competency LEVELS (not scores),
 * whether each meets the expectation, and the integration's strengths / development areas.
 * Never selected here: scores of any kind, gaps, peer averages, raw ratings and evidence,
 * assessor and expert opinions, the final recommendation, the detailed report file, finance,
 * other candidates and every psychological competency.
 */
export type MyCompetency = {
  name: string;
  categoryLabel: string;
  /** Band title of the consensus score on the competency's scale, e.g. «پیشرفته». */
  level: string | null;
  /** Gate / descriptive competencies have no level; `meets` is the pass/fail or level check. */
  meets: boolean | null;
};

export type MyAssessment = {
  id: string;
  center: string;
  centerCode: string;
  target: string;
  startDate: string | null;
  endDate: string | null;
  statusLabel: string;
  statusTone: string;
  finalized: boolean;
  finalizedAt: string | null;
  strengths: string | null;
  developmentAreas: string | null;
  competencies: MyCompetency[];
};

const PSYCHOLOGICAL = "psychological";

export async function myAssessments(personId: string): Promise<MyAssessment[]> {
  const [rows, fallback] = await Promise.all([
    db.assessmentCandidate.findMany({
      where: { personId },
      select: {
        id: true,
        status: true,
        finalizedAt: true,
        strengths: true,
        developmentAreas: true,
        center: { select: { title: true, code: true, startDate: true, endDate: true } },
        targetJobTitle: { select: { name: true } },
        targetUnit: { select: { name: true } },
        profile: {
          select: {
            consensusScore: true,
            expectedScore: true,
            passed: true,
            competency: {
              select: {
                name: true,
                category: true,
                scoring: true,
                sortOrder: true,
                scale: { select: { levels: { select: { title: true, minScore: true } } } },
              },
            },
          },
        },
      },
      orderBy: [{ finalizedAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
    }),
    defaultScale(),
  ]);
  const fallbackLevels = fallback?.levels ?? [];
  return rows.map((r) => {
    const finalized = r.status === "finalized" && r.finalizedAt !== null;
    const s = candidateStatusOf(r.status);
    return {
      id: r.id,
      center: r.center.title,
      centerCode: r.center.code,
      target: `${r.targetJobTitle.name}${r.targetUnit ? ` — ${r.targetUnit.name}` : ""}`,
      startDate: r.center.startDate?.toISOString() ?? null,
      endDate: r.center.endDate?.toISOString() ?? null,
      statusLabel: s.label,
      statusTone: s.tone,
      finalized,
      finalizedAt: finalized ? r.finalizedAt!.toISOString() : null,
      // Before finalization nothing of the integration session is shown.
      strengths: finalized ? r.strengths : null,
      developmentAreas: finalized ? r.developmentAreas : null,
      competencies: finalized
        ? r.profile
            .filter((p) => p.competency.category !== PSYCHOLOGICAL)
            .sort(
              (a, b) =>
                a.competency.sortOrder - b.competency.sortOrder ||
                a.competency.name.localeCompare(b.competency.name, "fa"),
            )
            .map((p): MyCompetency => {
              const scored = p.competency.scoring === "scored";
              const levels = p.competency.scale?.levels ?? fallbackLevels;
              return {
                name: p.competency.name,
                categoryLabel: competencyCategoryOf(p.competency.category).label,
                level: scored ? (levelFor(levels, p.consensusScore)?.title ?? null) : null,
                meets: scored
                  ? p.consensusScore !== null && p.expectedScore !== null
                    ? p.consensusScore >= p.expectedScore
                    : null
                  : p.passed,
              };
            })
        : [],
    };
  });
}
