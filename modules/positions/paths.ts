/** Routes and access rule of «مشخصات شغل» (org tree, job catalogue, work posts). Client-safe. */
import type { PermissionKey } from "@/lib/permissions";

export const POSITIONS_HREF = "/admin/positions";
export const STRUCTURE_HREF = `${POSITIONS_HREF}/structure`;
export const FAMILIES_HREF = `${POSITIONS_HREF}/job-families`;
export const TITLES_HREF = `${POSITIONS_HREF}/job-titles`;

export const ORG_UNITS_API = "/api/admin/org-units";
export const FAMILIES_API = "/api/admin/job-families";
export const TITLES_API = "/api/admin/job-titles";
export const POSTS_API = "/api/admin/work-posts";

/** One permission for the whole section (super-admin only today, D-101/D-706). */
export const POSITIONS_RULE = { permission: "admin.job_positions" as PermissionKey };

export const structureHref = (unitId?: string | null) =>
  unitId ? `${STRUCTURE_HREF}?unit=${unitId}` : STRUCTURE_HREF;
