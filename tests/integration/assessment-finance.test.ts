import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as removeContract, PUT as updateContract } from "@/app/api/admin/assessment-contracts/[id]/route";
import { GET as listContracts, POST as createContract } from "@/app/api/admin/assessment-contracts/route";
import { DELETE as removeCost, GET as getCost, PUT as updateCost } from "@/app/api/admin/assessment-costs/[id]/route";
import { POST as createCost } from "@/app/api/admin/assessment-costs/route";
import { GET as listCenters } from "@/app/api/admin/assessment-centers/route";
import { db } from "@/lib/db";
import { centreFinanceDto } from "@/modules/assessment-finance/costs";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

/** A centre with three candidates (fixtures straight in the DB; finance goes through the API). */
async function fixture() {
  const family = await db.jobFamily.create({ data: { name: "گروه آزمون" } });
  const title = await db.jobTitle.create({ data: { name: "مدیر آزمون", familyId: family.id, level: 2 } });
  const path = await db.assignmentEntryPath.create({ data: { name: "مسیر آزمون", kind: "appointment" } });
  const center = await db.assessmentCenter.create({ data: { code: "AC-F", title: "کانون مالی", entryPathId: path.id } });
  const other = await db.assessmentCenter.create({ data: { code: "AC-G", title: "کانون دیگر", entryPathId: path.id } });
  const cands: string[] = [];
  for (const n of ["الف", "ب", "پ"]) {
    const p = await db.personProfile.create({ data: { firstName: "فرد", lastName: n } });
    const c = await db.assessmentCandidate.create({
      data: { centerId: center.id, personId: p.id, targetJobTitleId: title.id, status: "present" },
    });
    cands.push(c.id);
  }
  return { center: center.id, other: other.id, cands };
}

const contract = (centerId: string, extra: Record<string, unknown> = {}) => ({
  number: "K-1404-01",
  title: "قرارداد برگزاری کانون",
  provider: "مؤسسه‌ی آزمون",
  totalAmount: 1000,
  currency: "IRR",
  status: "active",
  centers: [{ centerId, amount: 900 }],
  ...extra,
});

describe("centre finance access (D-1407)", () => {
  it("needs admin.assessment_finance — centre admins without it are refused", async () => {
    expect((await call(listContracts)).status).toBe(401);
    for (const role of ["viewer", "assessor", "holding_admin", "company_admin"]) {
      const { cookie } = await createUser(role);
      expect((await call(listContracts, { cookie })).status, role).toBe(403);
      expect((await call(createCost, { cookie, body: {} })).status, role).toBe(403);
    }
    // A holding admin still opens centres (assessment logic and access unchanged).
    const { cookie } = await createUser("holding_admin");
    expect((await call(listCenters, { cookie })).status).toBe(200);
  });
});

describe("contracts and costs (D-1402..D-1406)", () => {
  it("records shares, direct and shared costs, and computes totals, people and the difference", async () => {
    const { cookie } = await createUser("super_admin");
    const f = await fixture();

    const over = await call(createContract, { cookie, body: contract(f.center, { centers: [{ centerId: f.center, amount: 1001 }] }) });
    expect(over.status).toBe(400);
    const two = await call(createContract, {
      cookie,
      body: contract(f.center, { centers: [{ centerId: f.center, amount: 500 }, { centerId: f.other, amount: 500 }] }),
    });
    expect(two.status, "several centres need a basis").toBe(400);

    const k = await call(createContract, { cookie, body: contract(f.center) });
    expect(k.status, JSON.stringify(k.json)).toBe(201);
    const kid = k.json.item.id as string;
    expect(k.json.item.unallocated).toBe(100);

    const direct = await call(createCost, {
      cookie,
      body: { centerId: f.center, contractId: kid, kind: "direct", category: "assessment_test", title: "آزمون", amount: 50, candidateId: f.cands[0] },
    });
    expect(direct.status, JSON.stringify(direct.json)).toBe(201);
    const shared = await call(createCost, {
      cookie,
      body: {
        centerId: f.center, contractId: kid, kind: "shared", category: "assessor_fee", title: "حق‌الزحمه", amount: 700,
        method: "equal", shares: f.cands.map((candidateId) => ({ candidateId, amount: null })),
      },
    });
    expect(shared.status, JSON.stringify(shared.json)).toBe(201);
    expect(shared.json.item.shares.map((s: { computed: number }) => s.computed)).toEqual([234, 233, 233]);

    const badManual = await call(createCost, {
      cookie,
      body: {
        centerId: f.center, kind: "shared", category: "venue", title: "سالن", amount: 100, method: "manual",
        shares: [{ candidateId: f.cands[0], amount: 40 }],
      },
    });
    expect(badManual.status).toBe(400);
    const wrongContract = await call(createCost, {
      cookie,
      body: { centerId: f.other, contractId: kid, kind: "shared", category: "venue", title: "x", amount: 1, method: "equal", shares: [] },
    });
    expect(wrongContract.status).toBe(400);

    const fin = await centreFinanceDto(f.center);
    expect(fin.totals).toEqual([
      { currency: "IRR", contractShare: 900, costs: 750, direct: 50, shared: 700, allocated: 750, difference: 150 },
    ]);
    expect(fin.people.find((p) => p.candidateId === f.cands[0])!.totals).toEqual([
      { currency: "IRR", direct: 50, shared: 234, total: 284 },
    ]);
    expect(fin.issues.some((i) => i.message.includes("کمتر از سهم قرارداد"))).toBe(true);

    // Never hard-deleted: DELETE is refused, void keeps the row but leaves every total.
    const sid = shared.json.item.id as string;
    expect((await call(removeCost, { cookie, method: "DELETE", params: { id: sid } })).status).toBe(409);
    const body = (await call(getCost, { cookie, params: { id: sid } })).json.item;
    const voided = await call(updateCost, {
      cookie, method: "PUT", params: { id: sid },
      body: { ...body, shares: body.shares.map((s: { candidateId: string }) => ({ candidateId: s.candidateId, amount: null })), status: "void", voidReason: "ثبت تکراری" },
    });
    expect(voided.status, JSON.stringify(voided.json)).toBe(200);
    expect((await centreFinanceDto(f.center)).totals[0]!.costs).toBe(50);
    const again = { ...body, shares: body.shares.map((s: { candidateId: string }) => ({ candidateId: s.candidateId, amount: null })), status: "active" };
    expect((await call(updateCost, { cookie, method: "PUT", params: { id: sid }, body: again })).status, "void is final").toBe(409);

    // A contract with history is not deleted and keeps the centre its costs are paid under.
    expect((await call(removeContract, { cookie, method: "DELETE", params: { id: kid } })).status).toBe(409);
    const drop = await call(updateContract, { cookie, method: "PUT", params: { id: kid }, body: contract(f.other, { centers: [{ centerId: f.other, amount: 100 }] }) });
    expect(drop.status).toBe(409);

    // Every change is in the audit log with its field diff.
    const logs = await db.adminChangeLog.findMany({ where: { resource: { in: ["assessment_contracts", "assessment_center_costs"] } } });
    expect(logs.map((l) => `${l.resource}:${l.action}`).sort()).toEqual([
      "assessment_center_costs:create",
      "assessment_center_costs:create",
      "assessment_center_costs:update",
      "assessment_contracts:create",
    ]);
    // A candidate with costs cannot vanish from under them.
    await expect(db.assessmentCandidate.delete({ where: { id: f.cands[0] } })).rejects.toThrow();
  });
});
