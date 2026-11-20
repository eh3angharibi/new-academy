import "server-only";
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { hashPassword, type CurrentUser } from "@/lib/auth/session";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerFieldLabels, registerTableLabels } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import type { UserDto, userCreateSchema, userUpdateSchema } from "./schema";

registerTableLabels({ users: "کاربران" });
registerFieldLabels({ mobile: "شماره موبایل", national_id: "کد ملی" });

type Row = Prisma.UserGetPayload<{ include: { role: true } }>;

export function toUserDto(u: Row): UserDto {
  return {
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    fullName: fullName(u),
    mobile: u.mobile,
    nationalId: u.nationalId,
    email: u.email,
    roleSlug: u.roleSlug,
    roleName: u.role.name,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  };
}

async function assertRole(slug: string) {
  const role = await db.role.findUnique({ where: { slug } });
  if (!role) throw badRequest("نقش انتخاب‌شده معتبر نیست", { roleSlug: "نقش معتبر نیست" });
  return role;
}

type Create = z.output<typeof userCreateSchema>;
type Update = z.output<typeof userUpdateSchema>;

export const userService: CrudService<Create, Update, UserDto> = {
  async list() {
    const rows = await db.user.findMany({ include: { role: true }, orderBy: { createdAt: "desc" } });
    return rows.map(toUserDto);
  },

  async get(_user, id) {
    const row = await db.user.findUnique({ where: { id }, include: { role: true } });
    return row ? toUserDto(row) : null;
  },

  async create(_user, data) {
    await assertRole(data.roleSlug);
    const { password, ...rest } = data;
    const row = await db.user.create({
      data: { ...rest, passwordHash: await hashPassword(password) },
      include: { role: true },
    });
    return toUserDto(row);
  },

  async update(actor: CurrentUser, id, data) {
    const current = await db.user.findUnique({ where: { id } });
    if (!current) throw notFound();
    await assertRole(data.roleSlug);
    if (actor.id === id && (!data.isActive || data.roleSlug !== current.roleSlug)) {
      throw badRequest("نمی‌توانید نقش یا وضعیت حساب خودتان را تغییر دهید");
    }
    const { password, ...rest } = data;
    // Role, status or password changes revoke existing sessions.
    const revoke = !!password || data.roleSlug !== current.roleSlug || (current.isActive && !data.isActive);
    const row = await db.user.update({
      where: { id },
      data: {
        ...rest,
        ...(password ? { passwordHash: await hashPassword(password) } : {}),
        ...(revoke ? { tokenVersion: { increment: 1 } } : {}),
      },
      include: { role: true },
    });
    return toUserDto(row);
  },

  async remove(actor, id) {
    if (actor.id === id) throw conflict("نمی‌توانید حساب کاربری خودتان را حذف کنید");
    const target = await db.user.findUnique({ where: { id }, include: { role: true } });
    if (!target) throw notFound();
    if (target.role.isSuper) {
      const supers = await db.user.count({ where: { role: { isSuper: true }, isActive: true } });
      if (supers <= 1) throw conflict("آخرین ادمین کل سامانه قابل حذف نیست");
    }
    await db.user.delete({ where: { id } });
  },
};

export async function listRoleOptions() {
  const roles = await db.role.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return roles.map((r) => ({ value: r.slug, label: r.isActive ? r.name : `${r.name} (غیرفعال)` }));
}
