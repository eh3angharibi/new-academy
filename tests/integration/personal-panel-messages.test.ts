import { beforeEach, describe, expect, it } from "vitest";
import { PATCH as setStatus } from "@/app/api/admin/center-messages/[id]/route";
import { POST as reply } from "@/app/api/admin/center-messages/[id]/posts/route";
import { GET as inbox } from "@/app/api/admin/center-messages/route";
import { GET as feedbackReport } from "@/app/api/admin/system-feedback/route";
import { GET as myFeedback, PUT as saveFeedback } from "@/app/api/viewer/feedback/route";
import { POST as closeMine } from "@/app/api/viewer/messages/[id]/close/route";
import { POST as postMine } from "@/app/api/viewer/messages/[id]/posts/route";
import { GET as listMine, POST as sendMine } from "@/app/api/viewer/messages/route";
import { db } from "@/lib/db";
import { openMyMessage, unreadMessageCount } from "@/modules/center-messages/service";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const send = async (cookie: string, subject = "درخواست اتصال پرونده") => {
  const res = await call(sendMine, { cookie, body: { subject, body: "لطفاً حساب مرا وصل کنید." } });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json.item.id as string;
};

describe("messages to the centre head — author side (D-1705)", () => {
  it("an account sees and writes only its own threads", async () => {
    const a = await createUser("viewer");
    const b = await createUser("viewer");
    const id = await send(a.cookie);

    expect((await call(listMine, { cookie: a.cookie })).json.items).toHaveLength(1);
    expect((await call(listMine, { cookie: b.cookie })).json.items).toEqual([]);
    expect(await openMyMessage(b.user.id, id)).toBeNull();
    const foreignPost = await call(postMine, { cookie: b.cookie, params: { id }, body: { body: "x" } });
    expect(foreignPost.status).toBe(404);
    expect((await call(closeMine, { cookie: b.cookie, params: { id } })).status).toBe(404);
    expect(await db.centerMessagePost.count({ where: { messageId: id } })).toBe(1);
  });

  it("validates input, needs viewer.contact and rate-limits sending", async () => {
    const a = await createUser("viewer");
    const bad = await call(sendMine, { cookie: a.cookie, body: { subject: "", body: "" } });
    expect(bad.status).toBe(400);
    expect(bad.json.fieldErrors.subject).toBeTruthy();
    const assessor = await createUser("assessor");
    expect(
      (await call(sendMine, { cookie: assessor.cookie, body: { subject: "s", body: "b" } })).status,
    ).toBe(403);
    expect((await call(listMine)).status).toBe(401);
    // The invalid request above already counted: 1 + 4 = the limit of 5 in ten minutes.
    for (let i = 0; i < 4; i += 1) await send(a.cookie, `موضوع ${i}`);
    expect((await call(sendMine, { cookie: a.cookie, body: { subject: "s", body: "b" } })).status).toBe(429);
  });

  it("a closed thread takes no follow-up", async () => {
    const a = await createUser("viewer");
    const id = await send(a.cookie);
    expect((await call(closeMine, { cookie: a.cookie, params: { id } })).status).toBe(200);
    expect((await call(postMine, { cookie: a.cookie, params: { id }, body: { body: "x" } })).status).toBe(
      409,
    );
  });
});

describe("centre-head inbox (D-1706)", () => {
  it("needs admin.center_inbox — not granted to holding/company admins by default", async () => {
    for (const role of ["viewer", "assessor", "holding_admin", "company_admin"]) {
      const { cookie } = await createUser(role);
      expect((await call(inbox, { cookie })).status, role).toBe(403);
    }
  });

  it("reply → answered + «پاسخ تازه» for the author; follow-up → received; status changes are audited", async () => {
    const author = await createUser("viewer");
    const staff = await createUser("super_admin");
    const id = await send(author.cookie);

    const list = await call(inbox, { cookie: staff.cookie });
    expect(list.json.items[0].sender.fullName).toBe(`${author.user.firstName} ${author.user.lastName}`);

    expect(
      (await call(reply, { cookie: staff.cookie, params: { id }, body: { body: "بررسی شد." } })).status,
    ).toBe(201);
    expect(await unreadMessageCount(author.user.id)).toBe(1);
    const thread = (await openMyMessage(author.user.id, id))!;
    expect(thread.status).toBe("answered");
    const staffPost = thread.items.find((p) => p.fromStaff)!;
    expect(staffPost.author).toBe("دفتر رئیس مرکز"); // the staff member's name stays internal
    expect(await unreadMessageCount(author.user.id)).toBe(0); // opening marks it seen

    await call(postMine, { cookie: author.cookie, params: { id }, body: { body: "سؤال دیگری دارم" } });
    expect((await db.centerMessage.findUniqueOrThrow({ where: { id } })).status).toBe("received");

    const patched = await call(setStatus, {
      method: "PATCH",
      cookie: staff.cookie,
      params: { id },
      body: { status: "closed" },
    });
    expect(patched.status).toBe(200);
    const m = await db.centerMessage.findUniqueOrThrow({ where: { id } });
    expect(m.status).toBe("closed");
    expect(m.closedAt).not.toBeNull();
    const bad = await call(setStatus, {
      method: "PATCH",
      cookie: staff.cookie,
      params: { id },
      body: { status: "x" },
    });
    expect(bad.status).toBe(400);

    const logs = await db.adminChangeLog.findMany({ where: { resource: "center_messages", resourceId: id } });
    expect(logs.length).toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(logs)).not.toContain("لطفاً حساب مرا وصل کنید"); // no message text in the audit
  });
});

describe("system feedback (D-1707)", () => {
  it("keeps one opinion per account, validates 1..5 and reports only to admin.system_feedback", async () => {
    const a = await createUser("viewer");
    const b = await createUser("viewer");
    expect((await call(saveFeedback, { method: "PUT", cookie: a.cookie, body: { rating: 0 } })).status).toBe(
      400,
    );
    expect((await call(saveFeedback, { method: "PUT", cookie: a.cookie, body: { rating: 6 } })).status).toBe(
      400,
    );
    const answers = { registration: "4", training: "unused" };
    expect(
      (await call(saveFeedback, { method: "PUT", cookie: a.cookie, body: { rating: 2, answers } })).status,
    ).toBe(200);
    expect(
      (await call(saveFeedback, { method: "PUT", cookie: a.cookie, body: { rating: 5, comment: "عالی" } }))
        .status,
    ).toBe(200);
    await call(saveFeedback, { method: "PUT", cookie: b.cookie, body: { rating: 4 } });

    expect(await db.systemFeedback.count()).toBe(2);
    expect((await call(myFeedback, { cookie: a.cookie })).json.item).toMatchObject({
      rating: 5,
      comment: "عالی",
      answers: { registration: "4" },
    });
    expect((await call(myFeedback, { cookie: b.cookie })).json.item.comment).toBeNull();

    for (const role of ["viewer", "holding_admin"]) {
      const { cookie } = await createUser(role);
      expect((await call(feedbackReport, { cookie })).status, role).toBe(403);
    }
    const admin = await createUser("super_admin");
    const report = await call(feedbackReport, { cookie: admin.cookie });
    expect(report.json).toMatchObject({ count: 2, average: 4.5, distribution: [0, 0, 0, 1, 1] });
    expect(report.json.rows).toContainEqual(
      expect.objectContaining({ rating: 5, answers: { registration: "4" } }),
    );
    expect(await db.reportAuditLog.count({ where: { reportKey: "system_feedback" } })).toBe(1);
  });
});
