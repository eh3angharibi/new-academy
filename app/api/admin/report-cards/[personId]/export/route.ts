import { requireAccess } from "@/lib/access";
import { logReportAccess } from "@/lib/audit";
import { csvFileName, csvHeaders, toCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { handle } from "@/lib/http";
import { fullName } from "@/lib/utils";
import type { ProfileRow } from "@/modules/report-card/schema";
import { getReportCard } from "@/modules/report-card/service";

type Ctx = { params: Promise<{ personId: string }> };

/** GET — the person’s latest finalized profile and scores as CSV (Excel), audited (D-813). */
export const GET = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireAccess(req, { permission: "admin.assessment_center" });
  const { personId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(personId)) throw notFound();
  const person = await db.personProfile.findUnique({
    where: { id: personId },
    select: { firstName: true, lastName: true, nationalId: true },
  });
  if (!person) throw notFound();
  const card = await getReportCard(personId);
  const e = card.latest;
  const head: [string, unknown][] = [
    ["نام", fullName(person)],
    ["کد ملی", person.nationalId],
    ["کانون", e ? `${e.center.title} (${e.center.code})` : ""],
    ["سمت هدف", e?.target],
    ["نمره‌ی کانون", e?.centerScore],
    ["نمره‌ی روانشناسی", e?.psychologyScore],
    ["نتیجه‌ی نهایی", e?.finalScore],
    ["توسعه‌پذیری", e?.developabilityScore],
    ["توصیه", e?.recommendationLabel],
  ];
  const summary = toCsv(head, [
    { header: "عنوان", value: (r) => r[0] },
    { header: "مقدار", value: (r) => r[1] },
  ]);
  const profile = toCsv<ProfileRow>(e?.profile ?? [], [
    { header: "شایستگی", value: (r) => r.name },
    { header: "دسته", value: (r) => r.categoryLabel },
    {
      header: "نمره",
      value: (r) => (r.scoring === "gate" ? (r.passed === null ? "" : r.passed ? "قبول" : "رد") : r.score),
    },
    { header: "سطح", value: (r) => r.level },
    { header: "مورد انتظار", value: (r) => r.expectedScore },
    { header: "گپ", value: (r) => r.gap },
    { header: "میانگین افراد", value: (r) => r.average },
    { header: "یادداشت", value: (r) => r.note },
  ]);
  await logReportAccess({
    actor: user,
    reportKey: "report_card",
    action: "export",
    route: new URL(req.url).pathname,
    metadata: { personId },
  });
  // Two blocks in one sheet; the second BOM is dropped so Excel reads one UTF-8 file.
  const body = `${summary}\r\n\r\n${profile.replace(/^﻿/, "")}`;
  return new Response(body, { headers: csvHeaders(csvFileName(`karnameh-${fullName(person)}`)) });
});
