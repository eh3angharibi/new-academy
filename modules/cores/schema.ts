import {
  z,
  zBool,
  zDate,
  zId,
  zIdArray,
  zOptionalId,
  zOptionalNumber,
  zOptionalText,
  zText,
} from "@/lib/zod";
import {
  ATTENDEE_STATUS_VALUES,
  MANUAL_MEMBERSHIP_VALUES,
  PROGRAM_KIND_VALUES,
  PROGRAM_STATUS_VALUES,
  PROPOSAL_KIND_VALUES,
  PROPOSAL_STATUS_VALUES,
  type AttendeeStatus,
  type MembershipStatus,
  type ProgramKind,
  type ProgramStatus,
  type ProposalKind,
  type ProposalStatus,
} from "./kinds";

const optionalLevel = z.preprocess(
  (v) => (v === "" || v == null ? null : Number(v)),
  z.number().int().min(1).max(3).nullable(),
);

export const coreSchema = z.object({
  familyId: zId(),
  level: optionalLevel,
  title: zOptionalText(200),
  secretary: zOptionalText(150),
  description: zOptionalText(4000),
  isActive: zBool().default(true),
});
export type CoreInput = z.input<typeof coreSchema>;
export type CoreValues = z.output<typeof coreSchema>;

export const membershipSchema = z.object({
  status: z.enum(MANUAL_MEMBERSHIP_VALUES),
  note: zOptionalText(2000),
});
export type MembershipInput = z.input<typeof membershipSchema>;
export type MembershipValues = z.output<typeof membershipSchema>;

export const programSchema = z.object({
  coreId: zId(),
  kind: z.enum(PROGRAM_KIND_VALUES),
  title: zText(200),
  heldOn: zDate(),
  hours: zOptionalNumber(0, 200),
  venue: zOptionalText(200),
  description: zOptionalText(4000),
  status: z.enum(PROGRAM_STATUS_VALUES).default("planned"),
  outcomes: zOptionalText(8000),
  /** On create: invite every active member. */
  inviteMembers: zBool().default(true),
});
export type ProgramInput = z.input<typeof programSchema>;
export type ProgramValues = z.output<typeof programSchema>;

export const attendanceSchema = z.object({
  cells: z.array(
    z.object({
      personId: zId(),
      status: z.union([z.enum(ATTENDEE_STATUS_VALUES), z.literal("")]),
    }),
  ),
});
export type AttendanceValues = z.output<typeof attendanceSchema>;

export const proposalSchema = z
  .object({
    coreId: zId(),
    programId: zOptionalId(),
    kind: z.enum(PROPOSAL_KIND_VALUES).default("proposal"),
    title: zText(300),
    description: zOptionalText(8000),
    raisedOn: zDate(),
    status: z.enum(PROPOSAL_STATUS_VALUES).default("submitted"),
    decisionId: zOptionalId(),
    authorIds: zIdArray(),
    note: zOptionalText(2000),
  })
  .superRefine((v, ctx) => {
    if (v.status === "approved" && !v.decisionId) {
      ctx.addIssue({
        code: "custom",
        path: ["decisionId"],
        message: "پیشنهاد تأییدشده باید مصوبه داشته باشد",
      });
    }
  });
export type ProposalInput = z.input<typeof proposalSchema>;
export type ProposalValues = z.output<typeof proposalSchema>;

export type CoreDto = {
  id: string;
  family: { id: string; name: string };
  level: number | null;
  levelLabel: string;
  title: string;
  secretary: string | null;
  description: string | null;
  isActive: boolean;
  stats: { members: number; programsHeld: number; proposalsApproved: number };
  createdAt: string;
  updatedAt: string;
};

export type MembershipDto = {
  id: string;
  coreId: string;
  person: { id: string; fullName: string };
  certificate: { id: string; number: string | null; levelLabel: string; expired: boolean } | null;
  status: MembershipStatus;
  statusLabel: string;
  /** «YYYY-MM-DD». */
  joinedAt: string;
  endedAt: string | null;
  endReason: string | null;
  note: string | null;
  /** Held programs of this core attended (present). */
  attended: number;
  approvedProposals: number;
};

export type ProgramDto = {
  id: string;
  coreId: string;
  coreTitle: string;
  kind: ProgramKind;
  kindLabel: string;
  title: string;
  heldOn: string;
  hours: number | null;
  venue: string | null;
  description: string | null;
  status: ProgramStatus;
  statusLabel: string;
  outcomes: string | null;
  attendees: { personId: string; fullName: string; status: AttendeeStatus }[];
  counts: { invited: number; present: number };
  proposals: number;
};

export type ProposalDto = {
  id: string;
  coreId: string;
  coreTitle: string;
  program: { id: string; title: string } | null;
  kind: ProposalKind;
  kindLabel: string;
  title: string;
  description: string | null;
  raisedOn: string;
  status: ProposalStatus;
  statusLabel: string;
  decision: { id: string; label: string } | null;
  authors: { id: string; fullName: string }[];
  note: string | null;
};
