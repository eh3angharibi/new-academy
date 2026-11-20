import { requireAccess } from "@/lib/access";
import { handle, ok } from "@/lib/http";

export const GET = handle(async (req: Request) => {
  const user = await requireAccess(req);
  return ok({
    user: {
      id: user.id,
      fullName: user.fullName,
      mobile: user.mobile,
      role: user.role,
      permissions: [...user.permissions],
      panels: user.panels,
    },
  });
});
