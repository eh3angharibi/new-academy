import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as removeCenter, PUT as updateCenter } from "@/app/api/admin/assessment-centers/[id]/route";
import { PUT as saveTeam } from "@/app/api/admin/assessment-centers/[id]/team/route";
import { GET as listCenters, POST as createCenter } from "@/app/api/admin/assessment-centers/route";
import { POST as createAssessor } from "@/app/api/admin/assessors/route";
import { POST as createEntryPath } from "@/app/api/admin/hr/entry-paths/route";
import { db } from "@/lib/db";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const admin = async () => (await createUser("super_admin")).cookie;

async function entryPath(cookie: string, kind: string, name: string) {
  const res = await call(createEntryPath, { cookie, body: { name, kind } });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json.item.id as string;
}

async function center(cookie: string, entryPathId: string, body: Record<string, unknown> = {}) {
  return call(createCenter, {
    cookie,
    body: { code: "AC-01", title: "کانون انتصابات ۱۴۰۴", entryPathId, ...body },
  });
}

async function assessor(cookie: string, lastName: string, isActive = true) {
  const res = await call(createAssessor, { cookie, body: { firstName: "ارزیاب", lastName, isActive } });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json.item.id as string;
}

describe("assessment centres access", () => {
  it("needs a session and admin.assessment_center", async () => {
    expect((await call(listCenters)).status).toBe(401);
    for (const role of ["viewer", "assessor"]) {
      const { cookie } = await createUser(role);
      expect((await call(listCenters, { cookie })).status, role).toBe(403);
      expect((await call(createCenter, { cookie, body: {} })).status, role).toBe(403);
    }
  });
});

describe("assessment centres (D-806, D-807)", () => {
  it("accepts only entry paths that lead to assessment", async () => {
    const cookie = await admin();
    const appointment = await entryPath(cookie, "appointment", "کانون انتصابات مدیریتی");
    const development = await entryPath(cookie, "development", "دوره‌های توسعه‌ای");

    const ok = await center(cookie, appointment);
    expect(ok.status, JSON.stringify(ok.json)).toBe(201);
    expect(ok.json.item).toMatchObject({
      code: "AC-01",
      status: "planned",
      centerWeight: 60,
      psychologyWeight: 40,
      entryPath: { name: "کانون انتصابات مدیریتی" },
      candidates: { total: 0 },
    });

    const bad = await center(cookie, development, { code: "AC-02" });
    expect(bad.status).toBe(400);
    expect(bad.json.fieldErrors.entryPathId).toBeTruthy();
  });

  it("validates weights, dates, cancel reason and unique code", async () => {
    const cookie = await admin();
    const path = await entryPath(cookie, "talent", "چمران ۱");
    const weights = await center(cookie, path, { centerWeight: 50, psychologyWeight: 40 });
    expect(weights.status).toBe(400);
    expect(weights.json.fieldErrors.psychologyWeight).toBeTruthy();
    const dates = await center(cookie, path, { startDate: "1404/07/10", endDate: "1404/07/01" });
    expect(dates.status).toBe(400);
    expect(dates.json.fieldErrors.endDate).toBeTruthy();
    const cancel = await center(cookie, path, { status: "cancelled" });
    expect(cancel.status).toBe(400);
    expect(cancel.json.fieldErrors.cancelReason).toBeTruthy();

    expect((await center(cookie, path)).status).toBe(201);
    const dup = await center(cookie, path, { title: "دیگر" });
    expect(dup.status).toBe(409);
    expect(dup.json.fieldErrors.code).toBeTruthy();
  });

  it("saves a team of active assessors and rejects inactive or repeated ones", async () => {
    const cookie = await admin();
    const path = await entryPath(cookie, "appointment", "انتصابات");
    const c = (await center(cookie, path)).json.item as { id: string };
    const a1 = await assessor(cookie, "یکم");
    const a2 = await assessor(cookie, "دوم");
    const off = await assessor(cookie, "غیرفعال", false);

    const team = await call(saveTeam, {
      cookie,
      method: "PUT",
      params: { id: c.id },
      body: { members: [{ assessorId: a1 }, { assessorId: a2 }] },
    });
    expect(team.status, JSON.stringify(team.json)).toBe(200);
    expect(team.json.item.team.map((m: { fullName: string }) => m.fullName)).toEqual([
      "ارزیاب یکم",
      "ارزیاب دوم",
    ]);

    const inactive = await call(saveTeam, {
      cookie,
      method: "PUT",
      params: { id: c.id },
      body: { members: [{ assessorId: off }] },
    });
    expect(inactive.status).toBe(400);
    const repeated = await call(saveTeam, {
      cookie,
      method: "PUT",
      params: { id: c.id },
      body: { members: [{ assessorId: a1 }, { assessorId: a1 }] },
    });
    expect(repeated.status).toBe(400);
    expect(await db.assessmentCenterAssessor.count({ where: { centerId: c.id } })).toBe(2);
  });

  it("updates and deletes a centre without candidates", async () => {
    const cookie = await admin();
    const path = await entryPath(cookie, "appointment", "انتصابات");
    const c = (await center(cookie, path)).json.item as { id: string };
    const upd = await call(updateCenter, {
      cookie,
      method: "PUT",
      params: { id: c.id },
      body: { code: "AC-01", title: "کانون بازنگری‌شده", entryPathId: path, status: "running" },
    });
    expect(upd.status, JSON.stringify(upd.json)).toBe(200);
    expect(upd.json.item).toMatchObject({ title: "کانون بازنگری‌شده", status: "running" });
    expect((await call(removeCenter, { cookie, method: "DELETE", params: { id: c.id } })).status).toBe(200);
    expect(await db.assessmentCenter.count()).toBe(0);
  });
});
