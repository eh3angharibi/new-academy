import { z, zBool, zOptionalText, zSlug, zSortOrder, zText } from "@/lib/zod";

export const roleSchema = z.object({
  slug: zSlug(),
  name: zText(100),
  description: zOptionalText(500),
  permissionKeys: z.array(z.string()).default([]),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type RoleInput = z.input<typeof roleSchema>;

export type RoleDto = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isSuper: boolean;
  permissionKeys: string[];
  sortOrder: number;
  isActive: boolean;
  userCount: number;
};
