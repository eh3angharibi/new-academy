import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/session";
import { addDays, formatDateFa } from "@/lib/date-fa";
import { saveUpload } from "@/lib/uploads";
import { saveDetailedReport } from "@/modules/assessment-ratings/detailed-report";
import { getIntegration } from "@/modules/assessment-ratings/integration";
import { recommendationOf } from "@/modules/assessment-centers/kinds";
import { people, staff, TAG, type Ids } from "./data";

const clean = (name: string) => name.replace(` · ${TAG}`, "");
type Document = { id: string; kind: "resume" | "result"; name: string; [key: string]: unknown };

/** Optional individual attachments. Only fill empty slots belonging to this scenario. */
export async function documents(ids: Ids, user: CurrentUser, files: string[]) {
  const docs: Document[] = [];
  const dates = new Map<string, Date>();
  for (const k of people) {
    const p = await db.personProfile.findUniqueOrThrow({
      where: { id: ids[k], legacyId: `${TAG}:person:${k}` },
      include: {
        assignments: {
          orderBy: { effectiveFrom: "desc" },
          include: { workPost: { include: { jobTitle: true } } },
        },
        assessmentCandidates: {
          where: { finalizedAt: { not: null }, legacyId: { startsWith: `${TAG}:candidate:` } },
          include: { center: true },
        },
        learningEnrollments: {
          where: { status: "passed", run: { code: { startsWith: TAG } } },
          include: { run: { include: { course: true } } },
        },
        fieldOfStudy: true,
        educationLevel: true,
        university: true,
      },
    });
    const name = `${p.firstName} ${clean(p.lastName)}`;
    if (!p.resumeId) {
      const job = p.assignments[0].workPost.jobTitle;
      const passed = p.learningEnrollments.map(
        (e) => `${clean(e.run.course.title)}، ${Number(e.earnedHours).toLocaleString("fa-IR")} ساعت`,
      );
      docs.push({
        kind: "resume",
        id: p.id,
        name,
        degree: `${p.educationLevel?.name} ${p.fieldOfStudy?.name}  |  ${p.university?.name}`,
        job: clean(job.name),
        responsibility: job.description,
        achievement: staff[k][9],
        changes: p.assignments.map(
          (a) =>
            `${clean(a.workPost.jobTitle.name)} از ${formatDateFa(a.effectiveFrom)} تا ${a.effectiveTo ? formatDateFa(a.effectiveTo) : "امروز"}`,
        ),
        learning: passed.length ? passed : ["حضور در تمرین مذاکره و برنامه بازآموزی برای تکمیل پروژه پایانی"],
        goal:
          staff[k][7] === "hr"
            ? "تدوین نمونه گزارش بازخورد با شاخص قابل پیگیری و بررسی اثر آن بر کیفیت پاسخ‌گویی به کارکنان."
            : "تهیه پیش‌بینی وصول و مقایسه آن با جریان نقد واقعی، همراه با گزارش علت سه انحراف اصلی.",
      });
    }
    for (const c of p.assessmentCandidates) {
      if (c.detailedReportFileId) continue;
      const { items, result } = await getIntegration(c.id);
      const scores = items
        .filter((i) => i.consensusScore !== null)
        .map((i) => {
          const diff = i.consensusScore! - i.expectedScore!;
          return [
            clean(i.name),
            i.expectedScore,
            i.consensusScore,
            diff === 0 ? "برابر" : `${Math.abs(diff)} ${diff < 0 ? "کمتر" : "بیشتر"}`,
          ];
        });
      dates.set(c.id, addDays(c.finalizedAt!, 2));
      docs.push({
        kind: "result",
        id: c.id,
        name,
        code: c.center.code,
        context: `${clean(c.center.title)}  |  ${formatDateFa(c.finalizedAt)}`,
        scores,
        score: result.finalScore,
        assessment: result.centerScore,
        reasoning: result.psychologyScore,
        gate: result.gatePassed ? "شرط محرمانگی احراز شد." : "شرط محرمانگی احراز نشد.",
        strength: result.strengths,
        development: result.developmentAreas,
        opinion: clean(result.growthCenterOpinion!),
        verdict: recommendationOf(result.recommendation!).label,
      });
    }
  }
  if (!docs.length) return;
  const payload: Record<string, string> = JSON.parse(
    execFileSync("python", ["scripts/test-63/documents.py"], {
      input: JSON.stringify(docs),
      maxBuffer: 8 * 1024 * 1024,
      encoding: "utf8",
    }),
  );
  for (const doc of docs) {
    const bytes = new Uint8Array(Buffer.from(payload[doc.id], "base64"));
    const title = doc.kind === "resume" ? `${TAG} - رزومه` : `${doc.code} - کارنامه`;
    const upload = await saveUpload(user, new File([bytes], `${title} ${doc.name}.pdf`), ["application/pdf"]);
    const artifact = await db.uploadArtifact.findUniqueOrThrow({ where: { id: upload.id } });
    files.push(artifact.fileId);
    if (doc.kind === "resume") {
      const updated = await db.personProfile.updateMany({
        where: { id: doc.id, resumeId: null },
        data: { resumeId: upload.id },
      });
      assert.equal(updated.count, 1);
    } else {
      const reportDate = dates.get(doc.id)!;
      await saveDetailedReport(doc.id, { fileId: upload.id }, user);
      await db.assessmentCandidate.update({ where: { id: doc.id }, data: { detailedReportAt: reportDate } });
      await db.personEvent.updateMany({
        where: { refId: doc.id, kind: "detailed_report_attached" },
        data: { occurredAt: reportDate },
      });
    }
  }
  console.log("Additional PDFs:", docs.length);
}
