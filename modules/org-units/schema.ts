import { z, zBool, zOptionalId, zOptionalText, zSortOrder, zText } from "@/lib/zod";
import { ORG_DOMAIN_VALUES, ORG_OPERATING_MODEL_VALUES, ORG_UNIT_KIND_KEYS, type OrgUnitKind } from "./kinds";

/** Optional pick from a fixed list; "" becomes null. */
const zOptionalChoice = (values: [string, ...string[]]) =>
  z.preprocess((v) => (v === "" || v === undefined ? null : v), z.enum(values).nullable());

/** Attributes a kind does not carry (kinds.ts `fields`) are cleared by the service. */
export const orgUnitSchema = z.object({
  parentId: zOptionalId(),
  kind: z.enum(ORG_UNIT_KIND_KEYS),
  name: zText(200),
  shortName: zOptionalText(100),
  code: zOptionalText(50),
  industry: zOptionalText(100),
  domain: zOptionalChoice(ORG_DOMAIN_VALUES),
  operatingModel: zOptionalChoice(ORG_OPERATING_MODEL_VALUES),
  provinceId: zOptionalId(),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type OrgUnitInput = z.input<typeof orgUnitSchema>;
export type OrgUnitValues = z.output<typeof orgUnitSchema>;

export type OrgUnitDto = {
  id: string;
  parentId: string | null;
  kind: OrgUnitKind;
  kindLabel: string;
  name: string;
  shortName: string | null;
  code: string | null;
  industry: string | null;
  domain: string | null;
  domainLabel: string | null;
  operatingModel: string | null;
  operatingModelLabel: string | null;
  provinceId: string | null;
  provinceName: string | null;
  /** Ancestors' names, root first («بنیاد / شرکت X»); empty for a root. */
  path: string[];
  childCount: number;
  postCount: number;
  /** Sum of post capacities directly in this unit. */
  seatCount: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
