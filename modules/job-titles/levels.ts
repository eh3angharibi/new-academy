/**
 * Fixed management scale (bylaws 3-2): 1 senior · 2 middle · 3 first-line, plus 4 for
 * non-managerial seats (outside certification and succession). Client-safe.
 */
export const MANAGEMENT_LEVELS = [
  { value: 1, label: "ارشد", managerial: true },
  { value: 2, label: "میانی", managerial: true },
  { value: 3, label: "پایه", managerial: true },
  { value: 4, label: "کارشناسی (غیرمدیریتی)", managerial: false },
] as const;

export type ManagementLevel = (typeof MANAGEMENT_LEVELS)[number]["value"];

export const managementLevelLabel = (v: number) =>
  MANAGEMENT_LEVELS.find((l) => l.value === v)?.label ?? "نامشخص";

export const isManagerialLevel = (v: number) => MANAGEMENT_LEVELS.some((l) => l.value === v && l.managerial);

/** Options for selects (values as strings). */
export const MANAGEMENT_LEVEL_OPTIONS = MANAGEMENT_LEVELS.map((l) => ({
  value: String(l.value),
  label: l.label,
}));
