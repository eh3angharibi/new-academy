import "server-only";
import { handle, ok } from "@/lib/http";
import { idParam, viewerApi } from "./context";
import { myLicense } from "./learning";

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/viewer/enrollments/<id>/license → the SpotPlayer key + personal link of one OWN
 * enrollment (D-1710). Fetched only on demand, never cached, never logged.
 */
export const myLicenseRoute = handle(async (req: Request, ctx: Ctx) => {
  const { personId } = await viewerApi(req, "viewer.learning");
  const res = ok(await myLicense(personId, await idParam(ctx)));
  res.headers.set("Cache-Control", "no-store, private");
  return res;
});
