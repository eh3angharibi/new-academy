import { beforeEach, describe, expect, it } from "vitest";
import { POST as certAction } from "@/app/api/admin/certificates/[id]/actions/route";
import { POST as issue } from "@/app/api/admin/certificates/[id]/issue/route";
import { DELETE as removeCert, PUT as updateCert } from "@/app/api/admin/certificates/[id]/route";
import { GET as listCerts, POST as createCert } from "@/app/api/admin/certificates/route";
import { GET as listDecisions, POST as createDecision } from "@/app/api/admin/governance-decisions/route";
import { POST as createPerson } from "@/app/api/admin/hr/people/route";
import { POST as createFamily } from "@/app/api/admin/job-families/route";
import { db } from "@/lib/db";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const admin = async () => (await createUser("super_admin")).cookie;

async function setup() {
  const cookie = await admin();
  const person = await call(createPerson, { cookie, body: { firstName: "سارا", lastName: "احمدی" } });
  expect(person.status, JSON.stringify(person.json)).toBe(201);
  const family = await call(createFamily, { cookie, body: { name: "مالی" } });
  const decision = await call(createDecision, {
    cookie,
    body: {
      body: "committee",
      familyId: family.json.item.id,
      number: "۱۴۰۵/۱۲",
      decidedAt: "1405/01/10",
      subject: "تأیید صلاحیت",
    },
  });
  expect(decision.status, JSON.stringify(decision.json)).toBe(201);
  return {
    cookie,
    personId: person.json.item.id as string,
    familyId: family.json.item.id as string,
    decisionId: decision.json.item.id as string,
  };
}

const signed = {
  centerHeadName: "رئیس مرکز",
  centerHeadSignedAt: "1405/01/12",
  committeeChairName: "رئیس کمیته",
  committeeChairSignedAt: "1405/01/12",
};

describe("organizing access", () => {
  it("needs a session and admin.organizing", async () => {
    expect((await call(listCerts)).status).toBe(401);
    expect((await call(listDecisions)).status).toBe(401);
    for (const role of ["viewer", "assessor"]) {
      const { cookie } = await createUser(role);
      expect((await call(listCerts, { cookie })).status, role).toBe(403);
      expect((await call(listDecisions, { cookie })).status, role).toBe(403);
    }
  });
});

describe("governance decisions (D-1009)", () => {
  it("requires a job family for a committee decision", async () => {
    const cookie = await admin();
    const res = await call(createDecision, {
      cookie,
      body: { body: "committee", number: "1", decidedAt: "1405/01/10", subject: "x" },
    });
    expect(res.status).toBe(400);
    expect(res.json.fieldErrors.familyId).toBeTruthy();
    const council = await call(createDecision, {
      cookie,
      body: { body: "council", number: "1", decidedAt: "1405/01/10", subject: "سیاست‌ها" },
    });
    expect(council.status, JSON.stringify(council.json)).toBe(201);
  });
});

describe("professional certificates (D-1005, D-1006, D-1010)", () => {
  it("needs an override reason when prerequisites are missing", async () => {
    const { cookie, personId, familyId } = await setup();
    const res = await call(createCert, { cookie, body: { personId, familyId, level: 2 } });
    expect(res.status).toBe(400);
    expect(res.json.fieldErrors.overrideReason).toBeTruthy();
  });

  it("issues with both signatures, numbers by Jalali year and locks editing", async () => {
    const { cookie, personId, familyId, decisionId } = await setup();
    const unsigned = await call(createCert, {
      cookie,
      body: { personId, familyId, level: 2, overrideReason: "سابقه‌ی مدیریتی" },
    });
    expect(unsigned.status, JSON.stringify(unsigned.json)).toBe(201);
    const id = unsigned.json.item.id as string;

    // One live certificate per person and family.
    const dup = await call(createCert, {
      cookie,
      body: { personId, familyId, level: 3, overrideReason: "x" },
    });
    expect(dup.status).toBe(409);

    const early = await call(issue, { cookie, params: { id }, body: { decisionId, issuedAt: "1405/01/15" } });
    expect(early.status).toBe(400);

    const upd = await call(updateCert, {
      cookie,
      method: "PUT",
      params: { id },
      body: { personId, familyId, level: 2, overrideReason: "سابقه‌ی مدیریتی", ...signed },
    });
    expect(upd.status, JSON.stringify(upd.json)).toBe(200);

    const ok = await call(issue, { cookie, params: { id }, body: { decisionId, issuedAt: "1405/01/15" } });
    expect(ok.status, JSON.stringify(ok.json)).toBe(200);
    const row = await db.professionalCertificate.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: "valid", number: "1405-0001" });
    expect(row.expiresAt).toBeTruthy();

    const again = await call(issue, { cookie, params: { id }, body: { decisionId, issuedAt: "1405/01/16" } });
    expect(again.status).toBe(400);
    const edit = await call(updateCert, {
      cookie,
      method: "PUT",
      params: { id },
      body: { personId, familyId, level: 1, overrideReason: "x", ...signed },
    });
    expect(edit.status).toBe(400);
    expect((await call(removeCert, { cookie, method: "DELETE", params: { id } })).status).toBe(400);
  });

  it("upgrades one level into a new certificate and revokes with a reason", async () => {
    const { cookie, personId, familyId, decisionId } = await setup();
    const c = await call(createCert, {
      cookie,
      body: { personId, familyId, level: 2, overrideReason: "سابقه", ...signed },
    });
    const id = c.json.item.id as string;
    await call(issue, { cookie, params: { id }, body: { decisionId, issuedAt: "1405/01/15" } });

    const up = await call(certAction, {
      cookie,
      params: { id },
      body: { kind: "upgraded", occurredAt: "1405/03/01", decisionId },
    });
    expect(up.status, JSON.stringify(up.json)).toBe(200);
    const nextId = up.json.item.id as string;
    expect(nextId).not.toBe(id);
    const next = await db.professionalCertificate.findUniqueOrThrow({ where: { id: nextId } });
    expect(next).toMatchObject({ level: 1, status: "valid", previousId: id, number: "1405-0002" });
    expect((await db.professionalCertificate.findUniqueOrThrow({ where: { id } })).status).toBe("upgraded");

    // Level 1 cannot go higher.
    const tooHigh = await call(certAction, {
      cookie,
      params: { id: nextId },
      body: { kind: "upgraded", occurredAt: "1405/03/02", decisionId },
    });
    expect(tooHigh.status).toBe(400);

    const noReason = await call(certAction, {
      cookie,
      params: { id: nextId },
      body: { kind: "revoked", occurredAt: "1405/04/01", decisionId },
    });
    expect(noReason.status).toBe(400);
    const revoked = await call(certAction, {
      cookie,
      params: { id: nextId },
      body: { kind: "revoked", occurredAt: "1405/04/01", decisionId, reason: "تخلف" },
    });
    expect(revoked.status).toBe(200);
    expect((await db.professionalCertificate.findUniqueOrThrow({ where: { id: nextId } })).status).toBe(
      "revoked",
    );
    expect(await db.certificateEvent.count({ where: { certificateId: nextId } })).toBe(2);
  });
});
