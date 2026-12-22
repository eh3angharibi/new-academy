import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as check, PUT as save } from "@/app/api/admin/sms-settings/route";
import { POST as requestOtp } from "@/app/api/auth/otp/route";
import { POST as login } from "@/app/api/auth/otp-login/route";
import { db } from "@/lib/db";
import { getLoginSmsSettings } from "@/modules/sms-settings/service";
import { call, createUser, freshDb } from "../support/api";

const fakeKey = "provider-test-secret";
const draft = { templateId: "۲۳۴۵۶۷", parameter: "OTP", enabled: true };
const template = { id: 234567, type: 1, status: 2, parameters: [{ name: "OTP" }] };
const provider = vi.fn<typeof fetch>();
const success = (data: object) => Response.json({ status: 1, data });

beforeEach(async () => {
  await freshDb();
  vi.stubEnv("SMS_LOGIN_DRIVER", "smsir");
  vi.stubEnv("SMSIR_API_KEY", fakeKey);
  vi.stubEnv("SMSIR_TEMPLATE_ID", "123456");
  vi.stubEnv("SMSIR_CODE_PARAMETER", "CODE");
  vi.stubGlobal("fetch", provider.mockReset());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("SMS.ir settings", () => {
  it("rejects anonymous and non-super admins before accessing SMS.ir", async () => {
    const { cookie } = await createUser("holding_admin");
    for (const handler of [check, save]) {
      expect((await call(handler, { body: draft })).status).toBe(401);
      expect((await call(handler, { cookie, body: draft })).status).toBe(403);
    }
    expect(provider).not.toHaveBeenCalled();
  });

  it("checks a draft without saving or sending, then uses saved settings immediately for login", async () => {
    const { cookie, user } = await createUser("super_admin");
    provider.mockResolvedValueOnce(success(template)).mockResolvedValueOnce(success(template));
    const checked = await call(check, { cookie, body: draft });
    expect(checked.status).toBe(200);
    expect(provider).toHaveBeenCalledWith(
      "https://api.sms.ir/v1/templates/234567",
      expect.objectContaining({ method: "GET", body: undefined, redirect: "error" }),
    );
    expect((await getLoginSmsSettings()).settings.templateId).toBe("123456");
    const saved = await call(save, { method: "PUT", cookie, body: draft });
    expect(saved.status).toBe(200);
    expect(saved.json.settings.templateId).toBe("234567");
    const audit = await db.adminChangeLog.findFirstOrThrow({ where: { resource: "sms_settings" } });
    expect(audit.actorId).toBe(user.id);
    const row = await db.appMeta.findUniqueOrThrow({ where: { key: "smsir.login" } });
    expect(JSON.stringify([checked.json, saved.json, audit, row, await getLoginSmsSettings()])).not.toContain(
      fakeKey,
    );

    provider.mockResolvedValueOnce(success({ messageId: 123, cost: 1 }));
    const sent = await call(requestOtp, { body: { mobile: user.mobile, kind: "login" } });
    expect(sent.status).toBe(200);
    expect(sent.json).not.toHaveProperty("devCode");
    expect(provider).toHaveBeenCalledTimes(3);
    const [url, init] = provider.mock.calls[2];
    expect(url).toBe("https://api.sms.ir/v1/send/verify");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("x-api-key")).toBe(fakeKey);
    const payload = JSON.parse(String(init?.body));
    expect(payload).toEqual({
      mobile: user.mobile,
      templateId: 234567,
      parameters: [{ name: "OTP", value: expect.stringMatching(/^\d{5}$/) }],
    });
    const code = payload.parameters[0].value;
    const attempt = () => call(login, { body: { mobile: user.mobile, code } });
    const sessions = await Promise.all([attempt(), attempt()]);
    expect(sessions.map((r) => r.status).sort()).toEqual([200, 400]);
    expect(sessions.find((r) => r.status === 200)?.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("rejects invalid input and unapproved or mismatched templates without changing settings", async () => {
    const { cookie } = await createUser("super_admin");
    for (const patch of [{ templateId: "../credit" }, { parameter: "#OTP#" }, { apiKey: fakeKey }]) {
      expect((await call(save, { cookie, body: { ...draft, ...patch } })).status).toBe(400);
    }
    expect(provider).not.toHaveBeenCalled();
    for (const patch of [{ status: 1 }, { type: 2 }, { id: 1 }, { parameters: [{ name: "CODE" }] }]) {
      provider.mockResolvedValueOnce(success({ ...template, ...patch }));
      expect((await call(save, { cookie, body: draft })).status).toBe(400);
    }
    expect((await getLoginSmsSettings()).settings.templateId).toBe("123456");
  });

  it("can turn off SMS login without contacting the provider or changing password reset", async () => {
    const { cookie, user } = await createUser("super_admin");
    const saved = await call(save, { method: "PUT", cookie, body: { ...draft, enabled: false } });
    expect(saved.status).toBe(200);
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await call(requestOtp, { body: { mobile: user.mobile, kind: "login" } })).status).toBe(503);
    expect(await db.otp.count()).toBe(0);
    const reset = await call(requestOtp, { body: { mobile: user.mobile, kind: "reset" } });
    expect(reset.json.devCode).toMatch(/^\d{5}$/);
    expect(provider).not.toHaveBeenCalled();
  });
});

describe("real login driver with a simulated provider", () => {
  it("keeps the last accepted code usable if another delivery fails", async () => {
    const { user } = await createUser("viewer");
    const body = { mobile: user.mobile, kind: "login" };
    vi.spyOn(console, "error").mockImplementation(() => {});
    provider
      .mockResolvedValueOnce(success({ messageId: 42 }))
      .mockResolvedValueOnce(Response.json({ status: 1, data: { messageId: 42 } }, { status: 503 }));
    expect((await call(requestOtp, { body })).status).toBe(200);
    const code = JSON.parse(String(provider.mock.calls[0][1]?.body)).parameters[0].value;
    expect((await call(requestOtp, { body })).status).toBe(502);
    expect((await call(login, { body: { mobile: user.mobile, code } })).status).toBe(200);
  });

  it("uses the configured template in production and fails closed on a missing key", async () => {
    const { user } = await createUser("viewer");
    vi.stubEnv("NODE_ENV", "production");
    const body = { mobile: user.mobile, kind: "login" };
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("SMSIR_API_KEY", "");
    expect((await call(requestOtp, { body })).status).toBe(503);
    expect(await db.otp.count()).toBe(0);
    vi.stubEnv("SMSIR_API_KEY", fakeKey);
    provider.mockResolvedValueOnce(success({ messageId: 987654 }));
    const response = await call(requestOtp, { body });
    expect(response.status).toBe(200);
    expect(response.json).not.toHaveProperty("devCode");
    const payload = JSON.parse(String(provider.mock.calls[0][1]?.body));
    expect(payload.templateId).toBe(123456);
    expect(payload.parameters[0].name).toBe("CODE");
  });

  it("keeps rejected or timed-out OTPs out of responses, logs, and verification, and rate limits retries", async () => {
    const { user } = await createUser("viewer");
    const body = { mobile: user.mobile, kind: "login" };
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    provider
      .mockResolvedValueOnce(Response.json({ status: 102, message: fakeKey }))
      .mockRejectedValueOnce(new Error(fakeKey))
      .mockResolvedValueOnce(success({}));
    for (let i = 0; i < 3; i++) {
      const response = await call(requestOtp, { body });
      expect(response.status).toBe(502);
      expect(response.json).not.toHaveProperty("devCode");
      expect(JSON.stringify([response.json, errors.mock.calls])).not.toContain(fakeKey);
    }
    expect((await call(requestOtp, { body })).status).toBe(429);
    expect(provider).toHaveBeenCalledTimes(3);
    expect(await db.otp.count({ where: { codeHash: { not: "" } } })).toBe(0);
  });
});
