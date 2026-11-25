/** Client-safe shapes of the learning and organizing sections of the report card (D-816). */

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";

export type LearningEnrollmentRow = {
  id: string;
  runId: string;
  courseTitle: string;
  runLabel: string;
  learningTypeLabel: string;
  /** «YYYY-MM-DD». */
  startDate: string | null;
  endDate: string | null;
  statusLabel: string;
  statusTone: Tone;
  attendancePercent: number | null;
  achievedPercent: number | null;
  earnedHours: number | null;
};

/** A catalogue course that develops a competency the person fell short on. */
export type CourseSuggestion = {
  courseId: string;
  title: string;
  hours: number;
  learningTypeLabel: string;
  /** Competencies with a gap this course develops, with the gap. */
  gaps: { name: string; gap: number }[];
};

export type LearningSection = {
  enrollments: LearningEnrollmentRow[];
  totals: {
    courses: number;
    passed: number;
    inProgress: number;
    hours: number;
    averageAchieved: number | null;
  };
  suggestions: CourseSuggestion[];
};

export type OrganizingSection = {
  certificates: {
    id: string;
    number: string | null;
    family: string;
    levelLabel: string;
    stateLabel: string;
    stateTone: Tone;
    issuedAt: string | null;
    expiresAt: string | null;
  }[];
  memberships: {
    id: string;
    core: string;
    statusLabel: string;
    statusTone: Tone;
    joinedAt: string;
    endedAt: string | null;
  }[];
  programs: {
    id: string;
    title: string;
    core: string;
    kindLabel: string;
    heldOn: string;
    attendanceLabel: string;
    hours: number | null;
  }[];
  proposals: {
    id: string;
    title: string;
    core: string;
    kindLabel: string;
    statusLabel: string;
    raisedOn: string;
  }[];
  successions: {
    id: string;
    needId: string;
    seat: string;
    statusLabel: string;
    statusTone: Tone;
    rankScore: number | null;
    introducedAt: string | null;
  }[];
  /** Present core-programme sessions and approved proposals (inputs of the bylaws’ monitoring score). */
  totals: {
    validCertificates: number;
    programsAttended: number;
    approvedProposals: number;
    successions: number;
  };
};
