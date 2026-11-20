import { beforeEach, describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as requestOtp } from "@/app/api/auth/otp/route";
import { POST as otpLogin } from "@/app/api/auth/otp-login/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";
import { db } from "@/lib/db";
import { call, cookieFrom, createUser, freshDb, TEST_PASSWORD } from "../support/api";

beforeEach(freshDb);

describe("password login", () => {
  it("logs in with mobile (Persian digits ok) + password and sets an httpOnly cookie", async () => {
    const { user } = await createUser("super_admin", { mobile: "09121112233" });
    const res = await call(login, { body: { mobile: "۰۹۱۲۱۱۱۲۲۳۳", password: TEST_PASSWORD } });
    expect(res.status).toBe(200);
    expect(res.json.redirectTo).toBe("/");
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    const session = await call(me, { cookie: cookieFrom(res.headers) });
    expect(session.json.user.id).toBe(user.id);
  });

  it("lands single-panel users on their panel and honours a safe `next`", async () => {
    await createUser("viewer", { mobile: "09121112234" });
    const a = await call(login, { body: { mobile: "09121112234", password: TEST_PASSWORD } });
    expect(a.json.redirectTo).toBe("/viewer");
    const b = await call(login, {
      body: { mobile: "09121112234", password: TEST_PASSWORD, next: "/admin/users" },
    });
    expect(b.json.redirectTo).toBe("/viewer"); // no admin panel → ignore next
    const c = await call(login, {
      body: { mobile: "09121112234", password: TEST_PASSWORD, next: "//evil.com" },
    });
    expect(c.json.redirectTo).toBe("/viewer");
  });

  it("rejects a wrong password with 401 and an inactive user with 403", async () => {
    await createUser("viewer", { mobile: "09121112235" });
    await createUser("viewer", { mobile: "09121112236", isActive: false });
    const wrong = await call(login, { body: { mobile: "09121112235", password: "nope12345" } });
    expect(wrong.status).toBe(401);
    expect(wrong.json.message).toBe("شماره موبایل یا رمز عبور اشتباه است");
    const inactive = await call(login, { body: { mobile: "09121112236", password: TEST_PASSWORD } });
    expect(inactive.status).toBe(403);
  });

  it("rate-limits repeated attempts with 429", async () => {
    await createUser("viewer", { mobile: "09121112237" });
    let last = 0;
    for (let i = 0; i < 11; i += 1) {
      last = (await call(login, { body: { mobile: "09121112237", password: "wrong1234" } })).status;
    }
    expect(last).toBe(429);
  });

  it("validates input with Persian field errors", async () => {
    const res = await call(login, { body: { mobile: "123", password: "" } });
    expect(res.status).toBe(400);
    expect(res.json.fieldErrors.mobile).toMatch(/موبایل/);
  });
});

describe("OTP", () => {
  it("registers a new viewer with a valid code", async () => {
    const sent = await call(requestOtp, { body: { mobile: "09125550001", kind: "register" } });
    expect(sent.status).toBe(200);
    expect(sent.json.devCode).toMatch(/^\d{5}$/);
    const otp = await db.otp.findFirstOrThrow({ where: { phone: "09125550001" } });
    expect(otp.codeHash).not.toBe(sent.json.devCode); // stored hashed

    const res = await call(register, {
      body: {
        firstName: "سارا",
        lastName: "احمدی",
        mobile: "09125550001",
        code: sent.json.devCode,
        password: "Abcd1234",
        passwordConfirm: "Abcd1234",
      },
    });
    expect(res.status).toBe(201);
    expect(res.json.redirectTo).toBe("/viewer");
    const user = await db.user.findUniqueOrThrow({ where: { mobile: "09125550001" } });
    expect(user.roleSlug).toBe("viewer");
    expect(await db.otp.count({ where: { phone: "09125550001" } })).toBe(0); // consumed
  });

  it("rejects a wrong code and refuses registering an existing mobile", async () => {
    await call(requestOtp, { body: { mobile: "09125550002", kind: "register" } });
    const bad = await call(register, {
      body: {
        firstName: "a",
        lastName: "b",
        mobile: "09125550002",
        code: "00000",
        password: "Abcd1234",
        passwordConfirm: "Abcd1234",
      },
    });
    expect(bad.status).toBe(400);
    await createUser("viewer", { mobile: "09125550003" });
    const dup = await call(requestOtp, { body: { mobile: "09125550003", kind: "register" } });
    expect(dup.status).toBe(409);
  });

  it("allows at most 3 code requests per minute per phone and kind", async () => {
    await createUser("viewer", { mobile: "09125550004" });
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      statuses.push((await call(requestOtp, { body: { mobile: "09125550004", kind: "login" } })).status);
    }
    expect(statuses).toEqual([200, 200, 200, 429]);
  });

  it("logs in with a code", async () => {
    await createUser("assessor", { mobile: "09125550005" });
    const sent = await call(requestOtp, { body: { mobile: "09125550005", kind: "login" } });
    const res = await call(otpLogin, { body: { mobile: "09125550005", code: sent.json.devCode } });
    expect(res.status).toBe(200);
    expect(res.json.redirectTo).toBe("/assessor");
  });

  it("resets the password and revokes old sessions", async () => {
    const { cookie } = await createUser("viewer", { mobile: "09125550006" });
    const sent = await call(requestOtp, { body: { mobile: "09125550006", kind: "reset" } });
    const res = await call(resetPassword, {
      body: {
        mobile: "09125550006",
        code: sent.json.devCode,
        password: "NewPass99",
        passwordConfirm: "NewPass99",
      },
    });
    expect(res.status).toBe(200);
    expect((await call(me, { cookie })).status).toBe(401); // old token revoked
    const ok = await call(login, { body: { mobile: "09125550006", password: "NewPass99" } });
    expect(ok.status).toBe(200);
  });

  it("returns 404 for unknown mobiles on login/reset", async () => {
    const res = await call(requestOtp, { body: { mobile: "09125550099", kind: "reset" } });
    expect(res.status).toBe(404);
  });
});
