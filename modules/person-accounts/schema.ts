import { z, zMobile } from "@/lib/zod";

/** Linking a person record to an account by the account's mobile (D-1704). */
export const linkAccountSchema = z.object({ mobile: zMobile() });
export type LinkAccountValues = z.infer<typeof linkAccountSchema>;

/** The account linked to a person record, as the admin sees it. */
export type PersonAccountDto = {
  userId: string;
  fullName: string;
  mobile: string;
  roleName: string;
  isActive: boolean;
};

export const personAccountApi = (personId: string) => `/api/admin/hr/people/${personId}/account`;
