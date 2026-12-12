import type { PermissionKey } from "@/lib/permissions";

export const TAG_SOURCES = ["hr", "assessment", "learning", "organizing"] as const;
export type TagSource = (typeof TAG_SOURCES)[number];

export const TAG_SOURCE_LABELS: Record<TagSource, string> = {
  hr: "منابع انسانی",
  assessment: "سنجش و ارزیابی",
  learning: "آموزش و توسعه",
  organizing: "ساماندهی و پایش",
};
export const TAG_SOURCE_PERMISSIONS: Record<TagSource, PermissionKey> = {
  hr: "admin.hr_core",
  assessment: "admin.assessment_center",
  learning: "admin.learning_development",
  organizing: "admin.organizing",
};
export const TAG_ACCESS = { anyOf: Object.values(TAG_SOURCE_PERMISSIONS) };
export const TAG_MANAGEMENT = { permission: TAG_SOURCE_PERMISSIONS.hr };
