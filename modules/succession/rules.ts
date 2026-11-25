/**
 * Ranking a person for a target post (SPEC §6 rule 7, D-1018). Pure and client-safe; also meant for
 * the talent pool. All scores are 0..100.
 */

export type RankInput = {
  targetPostId: string;
  targetLevel: number;
  /** Current primary seat, if any. */
  current: { workPostId: string; level: number } | null;
  /** Final result of the latest finalized assessment centre, if any. */
  assessmentScore: number | null;
  /** Average course score and total earned hours. */
  learning: { averageScore: number | null; hours: number };
  /** Levels of the person's primary seats, oldest first. */
  levelHistory: number[];
};

export type Rank = {
  fit: number;
  assessment: number;
  career: number;
  development: number;
  total: number;
  reasons: string[];
};

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Job fit: same post 100; no level 40; else 100 − |level difference| × 22. */
export function jobFit(targetPostId: string, targetLevel: number, current: RankInput["current"]) {
  if (current?.workPostId === targetPostId) return 100;
  if (!current) return 40;
  return clamp(100 - Math.abs(current.level - targetLevel) * 22);
}

/** Progress in the history of seat levels: steps climbed (lower number = higher level) out of 3. */
export function levelProgress(history: number[]) {
  if (history.length < 2) return 0;
  const first = history[0]!;
  const best = Math.min(...history);
  return clamp(((first - best) / 3) * 100);
}

export const developmentScore = (averageScore: number | null, hours: number) =>
  clamp(0.7 * (averageScore ?? 0) + 0.3 * Math.min(100, (hours / 120) * 100));

export function rank(input: RankInput): Rank {
  const fit = jobFit(input.targetPostId, input.targetLevel, input.current);
  const assessment = clamp(input.assessmentScore ?? 0);
  const development = developmentScore(input.learning.averageScore, input.learning.hours);
  const career = clamp(0.45 * levelProgress(input.levelHistory) + 0.55 * assessment);
  const total = 0.3 * fit + 0.3 * assessment + 0.2 * career + 0.2 * development;
  const reasons: string[] = [];
  if (fit >= 90) reasons.push("تناسب بالای سمت فعلی با سمت هدف");
  if (assessment >= 80) reasons.push("نتیجه‌ی ارزیابی قوی");
  if (career >= 75) reasons.push("مسیر شغلی رو به رشد");
  if (development >= 75) reasons.push("سابقه‌ی آموزش و توسعه‌ی مناسب");
  return {
    fit: round2(fit),
    assessment: round2(assessment),
    career: round2(career),
    development: round2(development),
    total: round2(total),
    reasons,
  };
}

/**
 * How a certificate level relates to the post level (D-1017): the same level is a match; one level
 * below (a larger number) is «نیازمند توسعه»; anything else is not offered by the system.
 */
export function certificateFit(certLevel: number, postLevel: number): "same" | "below" | null {
  if (certLevel === postLevel) return "same";
  if (certLevel === postLevel + 1) return "below";
  return null;
}
