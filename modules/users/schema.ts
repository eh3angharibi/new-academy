import { zPassword } from "@/modules/auth/schema";
import { z, zBool, zMobile, zOptionalNationalId, zSlug, zText } from "@/lib/zod";

const base = {
  firstName: zText(100),
  lastName: zText(100),
  mobile: zMobile(),
  nationalId: zOptionalNationalId(),
  email: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.email("ایمیل معتبر نیست").nullable(),
  ),
  roleSlug: zSlug(),
  isActive: zBool().default(true),
};

export const userCreateSchema = z.object({ ...base, password: zPassword() });

export const userUpdateSchema = z.object({
  ...base,
  /** Empty = keep the current password. */
  password: z.preprocess((v) => (v === "" ? undefined : v), zPassword().optional()),
});

export type UserCreateInput = z.input<typeof userCreateSchema>;
export type UserUpdateInput = z.input<typeof userUpdateSchema>;

export type UserDto = {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  mobile: string;
  nationalId: string | null;
  email: string | null;
  roleSlug: string;
  roleName: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};
