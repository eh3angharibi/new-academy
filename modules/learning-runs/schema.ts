import {
  z,
  zDate,
  zId,
  zInt,
  zNumber,
  zOptionalDate,
  zOptionalId,
  zOptionalNumber,
  zOptionalText,
  zOptionalUrl,
  zText,
} from "@/lib/zod";
import { DELIVERY_MODE_VALUES, type DeliveryMode } from "@/modules/learning-courses/kinds";
import {
  ATTENDANCE_STATUS_VALUES,
  ENROLLMENT_SOURCE_VALUES,
  EDITABLE_RUN_STATUSES,
  MANUAL_ENROLLMENT_STATUSES,
  type AttendanceStatus,
  type EnrollmentSource,
  type EnrollmentStatus,
  type RunStatus,
} from "./kinds";
import type { RunCriterion } from "./rules";

const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);
const editableStatus = EDITABLE_RUN_STATUSES.map((s) => s.value) as [RunStatus, ...RunStatus[]];
const manualStatus = MANUAL_ENROLLMENT_STATUSES.map((s) => s.value) as [
  EnrollmentStatus,
  ...EnrollmentStatus[],
];

export const runSchema = z
  .object({
    courseId: zId(),
    code: zOptionalText(30),
    title: zText(150),
    entryPathId: zOptionalId(),
    delivery: z.enum(DELIVERY_MODE_VALUES, { error: "شیوه‌ی ارائه را انتخاب کنید" }),
    startDate: zOptionalDate(),
    endDate: zOptionalDate(),
    instructor: zOptionalText(150),
    location: zOptionalText(300),
    onlineUrl: zOptionalUrl(),
    capacity: zOptionalNumber(1, 10_000).refine(
      (v) => v === null || Number.isInteger(v),
      "عدد باید صحیح باشد",
    ),
    planItemId: zOptionalId(),
    cost: zOptionalNumber(0, 9e15),
    status: z.enum(editableStatus).default("planned"),
    cancelReason: zOptionalText(1000),
    note: zOptionalText(2000),
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "تاریخ پایان نمی‌تواند پیش از تاریخ شروع باشد",
  })
  .refine((v) => v.status !== "cancelled" || !!v.cancelReason, {
    path: ["cancelReason"],
    message: "دلیل لغو را بنویسید",
  });
export type RunInput = z.input<typeof runSchema>;
export type RunValues = z.output<typeof runSchema>;

/** PUT …/<runId>/sessions — the whole list; rows with `id` keep their attendance. */
export const sessionsSchema = z.object({
  sessions: z
    .array(
      z.object({
        id: zOptionalId(),
        sessionDate: zDate(),
        startTime: zOptionalText(5).refine(
          (v) => v === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
          "مثلاً ۰۹:۳۰",
        ),
        hours: zNumber(0.5, 24),
        topic: zOptionalText(300),
      }),
    )
    .max(200),
});
export type SessionsValues = z.output<typeof sessionsSchema>;

/** POST …/<runId>/enrollments — add several people at once. */
export const enrollSchema = z.object({
  personIds: z.preprocess(toArray, z.array(z.uuid()).min(1, "دست‌کم یک نفر انتخاب کنید").max(500)),
  source: z.enum(ENROLLMENT_SOURCE_VALUES).default("direct"),
});
export type EnrollValues = z.output<typeof enrollSchema>;

/** PUT /api/admin/learning-enrollments/<id> — one participant. */
export const enrollmentSchema = z.object({
  status: z.enum(manualStatus),
  source: z.enum(ENROLLMENT_SOURCE_VALUES),
  spotPlayerLicense: zOptionalText(2000),
  spotPlayerUrl: zOptionalUrl(),
  note: zOptionalText(2000),
});
export type EnrollmentInput = z.input<typeof enrollmentSchema>;
export type EnrollmentValues = z.output<typeof enrollmentSchema>;

/** PUT …/<runId>/attendance — one mark per enrollment × session ("" = not taken). */
export const attendanceSchema = z.object({
  cells: z.array(
    z.object({
      enrollmentId: zId(),
      sessionId: zId(),
      status: z.union([z.enum(ATTENDANCE_STATUS_VALUES), z.literal("")]),
    }),
  ),
});
export type AttendanceValues = z.output<typeof attendanceSchema>;

/** PUT …/<runId>/scores — Likert 1..5 per enrollment × manual criterion ("" = not scored). */
export const scoresSchema = z.object({
  cells: z.array(
    z.object({
      enrollmentId: zId(),
      key: z.string().regex(/^c\d+$/),
      value: z.union([zInt(1, 5), z.literal("")]),
    }),
  ),
});
export type ScoresValues = z.output<typeof scoresSchema>;

/** POST …/<runId>/licenses — pasted rows «کد ملی ⇥ لایسنس ⇥ لینک». */
export const licensesSchema = z.object({ text: zText(200_000) });

/** A course offered in the run form, with what the form pre-fills. */
export type RunCourseOption = {
  value: string;
  label: string;
  delivery: DeliveryMode;
  instructor: string | null;
};

/** A plan row offered in the run form (filtered by the chosen course). */
export type RunPlanItemOption = { value: string; label: string; courseId: string };

export type SessionDto = {
  id: string;
  /** «YYYY-MM-DD». */
  sessionDate: string;
  startTime: string | null;
  hours: number;
  topic: string | null;
};

export type RunDto = {
  id: string;
  code: string | null;
  title: string;
  course: { id: string; title: string; durationHours: number; passThreshold: number };
  entryPath: { id: string; name: string } | null;
  delivery: DeliveryMode;
  deliveryLabel: string;
  /** Offline / blended runs carry SpotPlayer licences. */
  spotPlayer: boolean;
  startDate: string | null;
  endDate: string | null;
  instructor: string | null;
  location: string | null;
  onlineUrl: string | null;
  capacity: number | null;
  status: RunStatus;
  statusLabel: string;
  cancelReason: string | null;
  note: string | null;
  criteria: RunCriterion[];
  /** Row of the annual plan this run fulfils (D-911). */
  planItem: { id: string; planId: string; label: string } | null;
  /** Actual cost in rials. */
  cost: number | null;
  sessions: SessionDto[];
  /** Sum of session hours, or the course hours when there are no sessions. */
  totalHours: number;
  counts: { enrolled: number; active: number; passed: number; failed: number; dropped: number };
  finishedAt: string | null;
  finishedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EnrollmentDto = {
  id: string;
  runId: string;
  person: { id: string; fullName: string; nationalId: string | null; mobile: string | null };
  source: EnrollmentSource;
  sourceLabel: string;
  status: EnrollmentStatus;
  statusLabel: string;
  /** Manual criterion key → 1..5. */
  scores: Record<string, number>;
  /** Session id → mark. */
  attendance: Record<string, AttendanceStatus>;
  attendancePercent: number | null;
  /** Stored once the run is finished, computed live before that. */
  achievedPercent: number | null;
  earnedHours: number | null;
  /** Labels of criteria still without a value. */
  missing: string[];
  spotPlayerLicense: string | null;
  spotPlayerUrl: string | null;
  note: string | null;
};
