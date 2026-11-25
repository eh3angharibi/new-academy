import { z, zBool, zIdArray, zOptionalDate, zOptionalText, zSortOrder, zText } from "@/lib/zod";
import type { EntryKind, EntryStatus } from "./kinds";
import { ENTRY_KIND_VALUES, ENTRY_STATUS_VALUES } from "./kinds";

/** Empty select/array values arrive as "" or a single string from forms. */
const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

export const entryPathSchema = z
  .object({
    name: zText(150),
    code: zOptionalText(30),
    kind: z.enum(ENTRY_KIND_VALUES, { error: "نوع ورود را انتخاب کنید" }),
    status: z.enum(ENTRY_STATUS_VALUES).default("running"),
    startDate: zOptionalDate(),
    endDate: zOptionalDate(),
    description: zOptionalText(2000),
    familyIds: z.preprocess(toArray, zIdArray()),
    levels: z.preprocess(
      (v) => toArray(v).map((x) => Number(x)),
      z.array(z.number().int().min(1).max(4)).default([]),
    ),
    sortOrder: zSortOrder(),
    isActive: zBool().default(true),
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "تاریخ پایان نمی‌تواند پیش از تاریخ شروع باشد",
  });

export type EntryPathInput = z.input<typeof entryPathSchema>;
export type EntryPathValues = z.output<typeof entryPathSchema>;

/** How many people/assignments came in through a path, overall and per job family × level. */
export type EntryPathStats = {
  assignments: number;
  people: number;
  byFamily: { familyId: string; familyName: string; level: number; levelLabel: string; people: number }[];
};

export type EntryPathDto = {
  id: string;
  name: string;
  code: string | null;
  kind: EntryKind;
  kindLabel: string;
  status: EntryStatus;
  statusLabel: string;
  /** «YYYY-MM-DD». */
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  families: { id: string; name: string }[];
  /** Target management levels; empty = every level. */
  levels: number[];
  levelLabels: string[];
  stats: EntryPathStats;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

/** Option shape for pick-lists in later modules (assignments, competencies, participants). */
export type EntryPathOption = {
  value: string;
  label: string;
  isActive: boolean;
  kind: EntryKind;
  /** Empty = open to every family / level. */
  familyIds: string[];
  levels: number[];
};
