import type { PrismaClient } from "../../generated/prisma/client";
import { defaultPermissionsFor, SYSTEM_ROLES } from "../../lib/permissions";

/** Upserts the five system roles (used by the seed and by tests). */
export async function seedSystemRoles(db: PrismaClient) {
  for (const [i, r] of SYSTEM_ROLES.entries()) {
    await db.role.upsert({
      where: { slug: r.slug },
      create: {
        slug: r.slug,
        name: r.name,
        isSystem: true,
        isSuper: r.isSuper,
        sortOrder: i,
        permissionKeys: r.isSuper ? [] : defaultPermissionsFor(r.slug),
      },
      update: { isSystem: true, isSuper: r.isSuper },
    });
  }
}
