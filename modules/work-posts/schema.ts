import { z, zBool, zId, zInt, zOptionalText, zSortOrder } from "@/lib/zod";

export const workPostSchema = z.object({
  orgUnitId: zId(),
  jobTitleId: zId(),
  code: zOptionalText(50),
  capacity: zInt(1, 1000).default(1),
  isTarget: zBool().default(false),
  notes: zOptionalText(2000),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type WorkPostInput = z.input<typeof workPostSchema>;
export type WorkPostValues = z.output<typeof workPostSchema>;

/** Drops the root («بنیاد») from long labels only when the path is deeper than two levels. */
export const placeLabel = (path: string[]) => (path.length > 2 ? path.slice(1) : path).join(" / ");

/** «مدیر مالی — شرکت X / معاونت مالی» (the same text as `WorkPostDto.displayLabel`). */
export const postDisplayLabel = (jobTitleName: string, path: string[]) =>
  `${jobTitleName} — ${placeLabel(path)}`;

export type WorkPostDto = {
  id: string;
  orgUnitId: string;
  /** Unit path, root first, the unit itself last. */
  orgUnitPath: string[];
  orgUnitName: string;
  jobTitleId: string;
  jobTitleName: string;
  familyName: string;
  level: number;
  levelLabel: string;
  managerial: boolean;
  /** «مدیر مالی — شرکت X / معاونت مالی». */
  displayLabel: string;
  code: string | null;
  capacity: number;
  /** Names of the people sitting on it today (current assignments). */
  occupants: string[];
  isTarget: boolean;
  notes: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * A post as the posts table receives it (D-2001): only the fields it shows. The unit path comes
 * once per unit in the table's `paths` map instead of on every row, and the display label is
 * rebuilt with `postDisplayLabel`, so the page ships far less data for large organisations.
 */
export type WorkPostRow = Omit<
  WorkPostDto,
  "orgUnitPath" | "orgUnitName" | "jobTitleId" | "displayLabel" | "sortOrder" | "createdAt"
>;

/** Splits DTOs into slim rows and one path per unit (see `WorkPostRow`). */
export function toWorkPostRows(posts: WorkPostDto[]): {
  rows: WorkPostRow[];
  paths: Record<string, string[]>;
} {
  const paths: Record<string, string[]> = {};
  const rows = posts.map((p): WorkPostRow => {
    paths[p.orgUnitId] = p.orgUnitPath;
    return {
      id: p.id,
      orgUnitId: p.orgUnitId,
      jobTitleName: p.jobTitleName,
      familyName: p.familyName,
      level: p.level,
      levelLabel: p.levelLabel,
      managerial: p.managerial,
      code: p.code,
      capacity: p.capacity,
      occupants: p.occupants,
      isTarget: p.isTarget,
      notes: p.notes,
      isActive: p.isActive,
      updatedAt: p.updatedAt,
    };
  });
  return { rows, paths };
}
