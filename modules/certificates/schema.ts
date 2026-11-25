import { z, zDate, zId, zInt, zOptionalDate, zOptionalId, zOptionalText } from "@/lib/zod";
import { CERT_ACTIONS, type CertAction, type CertEventKind, type CertState, type CertStatus } from "./kinds";
import type { CertCheck } from "./rules";

/** Create / edit a pending certificate (before issue). */
export const certificateSchema = z.object({
  personId: zId(),
  familyId: zId(),
  level: zInt(1, 3),
  candidateId: zOptionalId(),
  decisionId: zOptionalId(),
  overrideReason: zOptionalText(2000),
  centerHeadName: zOptionalText(150),
  centerHeadSignedAt: zOptionalDate(),
  committeeChairName: zOptionalText(150),
  committeeChairSignedAt: zOptionalDate(),
  note: zOptionalText(4000),
});
export type CertificateInput = z.input<typeof certificateSchema>;
export type CertificateValues = z.output<typeof certificateSchema>;

/** Issue: the decision and the issue date (both signatures must already be on the record). */
export const issueSchema = z.object({
  decisionId: zId(),
  issuedAt: zDate(),
});
export type IssueInput = z.input<typeof issueSchema>;
export type IssueValues = z.output<typeof issueSchema>;

/** Renew, upgrade, downgrade or revoke a valid certificate. */
export const actionSchema = z
  .object({
    kind: z.enum(CERT_ACTIONS),
    occurredAt: zDate(),
    decisionId: zId(),
    /** Upgrade: the finalized result at the higher level (optional, D-1005). */
    candidateId: zOptionalId(),
    reason: zOptionalText(2000),
    note: zOptionalText(2000),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "revoked" && !v.reason) {
      ctx.addIssue({ code: "custom", path: ["reason"], message: "علت ابطال را بنویسید" });
    }
  });
export type ActionInput = z.input<typeof actionSchema>;
export type ActionValues = z.output<typeof actionSchema>;

export type CertEventDto = {
  id: string;
  kind: CertEventKind;
  kindLabel: string;
  /** «YYYY-MM-DD». */
  occurredAt: string;
  decision: { id: string; label: string } | null;
  detail: string | null;
  note: string | null;
  actor: string | null;
};

export type CertificateDto = {
  id: string;
  number: string | null;
  person: { id: string; fullName: string; nationalId: string | null };
  family: { id: string; name: string };
  level: number;
  levelLabel: string;
  status: CertStatus;
  /** Stored status + «منقضی» (computed). */
  state: CertState;
  stateLabel: string;
  /** «YYYY-MM-DD». */
  issuedAt: string | null;
  expiresAt: string | null;
  /** Days until the end of validity (negative = past), for valid certificates. */
  daysLeft: number | null;
  endedAt: string | null;
  endReason: string | null;
  renewals: number;
  candidate: {
    id: string;
    centerId: string;
    centerTitle: string;
    finalScore: number | null;
    recommendationLabel: string | null;
    targetTitle: string;
  } | null;
  decision: { id: string; label: string } | null;
  overrideReason: string | null;
  centerHeadName: string | null;
  centerHeadSignedAt: string | null;
  committeeChairName: string | null;
  committeeChairSignedAt: string | null;
  previous: { id: string; number: string | null; levelLabel: string } | null;
  next: { id: string; number: string | null; levelLabel: string } | null;
  /** Issue prerequisites (D-1006). */
  checks: CertCheck[];
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CertificateDetailDto = CertificateDto & { events: CertEventDto[] };

/** A finalized assessment result offered when linking a certificate. */
export type SourceOption = { value: string; label: string; personId: string };

export type { CertAction };
