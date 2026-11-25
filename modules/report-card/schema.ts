import type { Recommendation } from "@/modules/assessment-centers/kinds";
import type { CompetencyCategory, ScoringMode } from "@/modules/competencies/categories";
import type { LearningSection, OrganizingSection } from "./sections";

export const RESULTS_HREF = "/admin/assessment-results";
export const RESULTS_TITLE = "نتایج و کارنامه‌ها";
export const REPORT_EXPORT_API = "/api/admin/report-cards";

/** One competency of a finalized profile, with the peer average of the same competency. */
export type ProfileRow = {
  competencyId: string;
  name: string;
  category: CompetencyCategory;
  categoryLabel: string;
  scoring: ScoringMode;
  expectedScore: number | null;
  score: number | null;
  passed: boolean | null;
  /** expected − score; positive = shortfall. */
  gap: number | null;
  level: string | null;
  note: string | null;
  /** Mean consensus of every finalized candidate on this competency (incl. this one). */
  average: number | null;
  peers: number;
};

/** One centre the person took part in. */
export type AssessmentEntry = {
  candidateId: string;
  center: { id: string; code: string; title: string };
  target: string;
  statusLabel: string;
  finalizedAt: string | null;
  centerScore: number | null;
  psychologyScore: number | null;
  finalScore: number | null;
  developabilityScore: number | null;
  gatePassed: boolean | null;
  recommendation: Recommendation | null;
  recommendationLabel: string | null;
  strengths: string | null;
  developmentAreas: string | null;
  growthCenterOpinion: string | null;
  centerExpertOpinion: string | null;
  model: string | null;
  /** «کارنامه‌ی تفصیلی» attached to this result (D-818); downloaded via `detailedReportHref`. */
  detailedReport: { name: string; mimeType: string; size: number; attachedAt: string | null } | null;
};

export type ReportCard = {
  personId: string;
  /** The most recent finalized result and its profile (null before any). */
  latest: (AssessmentEntry & { profile: ProfileRow[] }) | null;
  /** Strongest / middle / weakest scored competency of the latest profile. */
  highlights: { best: ProfileRow | null; middle: ProfileRow | null; weakest: ProfileRow | null };
  assessments: AssessmentEntry[];
  /** Courses taken, results and courses that fit the profile’s gaps (D-816). */
  learning: LearningSection;
  /** Certificates, specialist cores and succession (D-816). */
  organizing: OrganizingSection;
};

/** A finalized result in the results list. */
export type ResultRow = {
  candidateId: string;
  personId: string;
  fullName: string;
  nationalId: string | null;
  center: { id: string; code: string; title: string };
  target: string;
  finalScore: number | null;
  centerScore: number | null;
  psychologyScore: number | null;
  recommendation: Recommendation | null;
  recommendationLabel: string | null;
  finalizedAt: string;
};
