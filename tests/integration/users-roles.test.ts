import { beforeEach, describe, expect, it } from "vitest";
import { GET as me } from "@/app/api/auth/me/route";
import { DELETE as deleteRole, PUT as updateRole } from "@/app/api/admin/roles/[id]/route";
import { GET as listRoles, POST as createRole } from "@/app/api/admin/roles/route";
import { DELETE as deleteUser, GET as getUser, PUT as updateUser } from "@/app/api/admin/users/[id]/route";
import { GET as listUsers, POST as createUser_ } from "@/app/api/admin/users/route";
import { db } from "@/lib/db";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const newUser = (over: Record<string, unknown> = {}) => ({
  firstName: "علی",
  lastName: "رضایی",
  mobile: "09127770001",
  nationalId: "",
  email: "",
  roleSlug: "viewer",
  password: "Abcd1234",
  isActive: true,
  ...over,
});

describe("access control on admin APIs", () => {
  it("401 without a session, 403 for roles without the permission, 200 for super admin", async () => {
    expect((await call(listUsers)).status).toBe(401);
    for (const role of ["viewer", "assessor", "holding_admin", "company_admin"]) {
      const { cookie } = await createUser(role);
      const res = await call(listUsers, { cookie });
      expect(res.status, role).toBe(403);
      expect(res.json.message).toBe("شما به این بخش دسترسی ندارید");
    }
    const { cookie } = await createUser("super_admin");
    expect((await call(listUsers, { cookie })).status).toBe(200);
  });

  it("re-reads role and status from the database on every request", async () => {
    const { user, cookie } = await createUser("super_admin");
    expect((await call(listUsers, { cookie })).status).toBe(200);
    await db.user.update({ where: { id: user.id }, data: { isActive: false } });
    expect((await call(listUsers, { cookie })).status).toBe(401);
  });

  it("revokes sessions when an admin changes a user's role", async () => {
    const admin = await createUser("super_admin");
    const target = await createUser("viewer");
    expect((await call(me, { cookie: target.cookie })).status).toBe(200);
    const res = await call(updateUser, {
      method: "PUT",
      cookie: admin.cookie,
      params: { id: target.user.id },
      body: newUser({ mobile: target.user.mobile, roleSlug: "assessor", password: "" }),
    });
    expect(res.status).toBe(200);
    expect((await call(me, { cookie: target.cookie })).status).toBe(401);
  });
});

describe("users CRUD", () => {
  it("creates, reads, rejects duplicates with Persian 409 and writes the audit log", async () => {
    const { cookie } = await createUser("super_admin");
    const created = await call(createUser_, { cookie, body: newUser() });
    expect(created.status).toBe(201);
    expect(created.json.message).toBe("کاربر با موفقیت ایجاد شد");
    const id = created.json.item.id;

    const read = await call(getUser, { cookie, params: { id } });
    expect(read.json.item.mobile).toBe("09127770001");
    expect(read.json.item).not.toHaveProperty("passwordHash");

    const dup = await call(createUser_, { cookie, body: newUser({ firstName: "دیگری" }) });
    expect(dup.status).toBe(409);
    expect(dup.json.message).toContain("شماره موبایل");
    expect(dup.json.fieldErrors).toEqual({ mobile: "این مقدار تکراری است" });

    const logs = await db.adminChangeLog.findMany({ where: { resource: "users", resourceId: id } });
    expect(logs.map((l) => l.action)).toEqual(["create"]);
  });

  it("rejects an unknown role and returns 404 for unknown/invalid ids", async () => {
    const { cookie } = await createUser("super_admin");
    const bad = await call(createUser_, { cookie, body: newUser({ roleSlug: "ghost" }) });
    expect(bad.status).toBe(400);
    expect(bad.json.fieldErrors.roleSlug).toBeTruthy();
    expect((await call(getUser, { cookie, params: { id: "not-a-uuid" } })).status).toBe(404);
    expect(
      (await call(getUser, { cookie, params: { id: "00000000-0000-4000-8000-000000000000" } })).status,
    ).toBe(404);
  });

  it("does not let admins delete themselves; deletes others and logs it", async () => {
    const admin = await createUser("super_admin");
    const self = await call(deleteUser, {
      method: "DELETE",
      cookie: admin.cookie,
      params: { id: admin.user.id },
    });
    expect(self.status).toBe(409);
    const other = await createUser("viewer");
    const res = await call(deleteUser, {
      method: "DELETE",
      cookie: admin.cookie,
      params: { id: other.user.id },
    });
    expect(res.status).toBe(200);
    expect(await db.adminChangeLog.count({ where: { action: "delete", resource: "users" } })).toBe(1);
  });
});

describe("roles", () => {
  it("strips super-only and unknown permission keys from custom roles", async () => {
    const { cookie } = await createUser("super_admin");
    const res = await call(createRole, {
      cookie,
      body: {
        slug: "hr_manager",
        name: "مدیر منابع انسانی",
        permissionKeys: ["admin.hr_core", "admin.users", "made.up"],
        sortOrder: 10,
        isActive: true,
      },
    });
    expect(res.status).toBe(201);
    expect(res.json.item.permissionKeys).toEqual(["admin.hr_core"]);
  });

  it("protects system roles and roles that are in use", async () => {
    const { cookie } = await createUser("super_admin");
    const roles = (await call(listRoles, { cookie })).json.items as { id: string; slug: string }[];
    const viewer = roles.find((r) => r.slug === "viewer")!;
    const sys = await call(deleteRole, { method: "DELETE", cookie, params: { id: viewer.id } });
    expect(sys.status).toBe(409);

    const custom = await call(createRole, {
      cookie,
      body: { slug: "temp_role", name: "موقت", permissionKeys: [] },
    });
    await createUser("temp_role");
    const inUse = await call(deleteRole, { method: "DELETE", cookie, params: { id: custom.json.item.id } });
    expect(inUse.status).toBe(409);
    expect(inUse.json.message).toMatch(/غیرفعال/);

    const rename = await call(updateRole, {
      method: "PUT",
      cookie,
      params: { id: viewer.id },
      body: { slug: "viewer2", name: "x", permissionKeys: [] },
    });
    expect(rename.status).toBe(400);
  });

  it("rejects a duplicate slug with 409", async () => {
    const { cookie } = await createUser("super_admin");
    const res = await call(createRole, { cookie, body: { slug: "viewer", name: "تکراری" } });
    expect(res.status).toBe(409);
  });
});
