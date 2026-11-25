import "server-only";
import { crudRoutes } from "@/lib/crud";
import { POSITIONS_RULE } from "@/modules/positions/paths";
import { orgUnitKindLabel } from "./kinds";
import { orgUnitSchema } from "./schema";
import { orgUnitService } from "./service";

export const orgUnitRoutes = crudRoutes({
  resource: "org_units",
  label: "واحد سازمانی",
  read: POSITIONS_RULE,
  createSchema: orgUnitSchema,
  updateSchema: orgUnitSchema,
  service: orgUnitService,
  summary: (u) => `${orgUnitKindLabel(u.kind)}: ${[...u.path, u.name].join(" / ")}`,
});
