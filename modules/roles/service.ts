import "server-only";
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerFieldLabels } from "@/lib/errors";
import { ALL_PERMISSION_KEYS, sanitizePermissionKeys } from "@/lib/permissions";
import type { RoleDto, roleSchema } from "./schema";

registerFieldLabels({ slug: "شناسه‌ی نقش" });

type Row = Prisma.RoleGetPayload<{ include: { _count: { select: { users: true } } } }>;
const withCount = { _count: { select: { users: true } } } as const;

function toRoleDto(r: Row): RoleDto {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    isSystem: r.isSystem,
    isSuper: r.isSuper,
    permissionKeys: r.isSuper ? ALL_PERMISSION_KEYS : r.permissionKeys,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    userCount: r._count.users,
  };
}

type Input = z.output<typeof roleSchema>;

export const roleService: CrudService<Input, Input, RoleDto> = {
  async list() {
    const rows = await db.role.findMany({
      include: withCount,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return rows.map(toRoleDto);
  },

  async get(_user, id) {
    const row = await db.role.findUnique({ where: { id }, include: withCount });
    return row ? toRoleDto(row) : null;
  },

  async create(_user, data) {
    const row = await db.role.create({
      data: { ...data, permissionKeys: sanitizePermissionKeys(data.permissionKeys, false) },
      include: withCount,
    });
    return toRoleDto(row);
  },

  async update(_user, id, data) {
    const current = await db.role.findUnique({ where: { id } });
    if (!current) throw notFound();
    if (current.isSystem && data.slug !== current.slug) {
      throw badRequest("شناسه‌ی نقش‌های سیستمی قابل تغییر نیست", { slug: "غیرقابل تغییر" });
    }
    if (current.isSuper && !data.isActive) throw badRequest("نقش ادمین کل را نمی‌توان غیرفعال کرد");
    const row = await db.role.update({
      where: { id },
      data: {
        ...data,
        permissionKeys: current.isSuper ? [] : sanitizePermissionKeys(data.permissionKeys, false),
      },
      include: withCount,
    });
    if (row.isActive !== current.isActive || row.slug !== current.slug) {
      await db.user.updateMany({ where: { roleSlug: row.slug }, data: { tokenVersion: { increment: 1 } } });
    }
    return toRoleDto(row);
  },

  async remove(_user, id) {
    const current = await db.role.findUnique({ where: { id }, include: withCount });
    if (!current) throw notFound();
    if (current.isSystem) throw conflict("نقش‌های سیستمی قابل حذف نیستند");
    if (current._count.users > 0) {
      throw conflict("این نقش به کاربرانی اختصاص داده شده و قابل حذف نیست؛ به‌جای حذف آن را غیرفعال کنید");
    }
    await db.role.delete({ where: { id } });
  },
};
