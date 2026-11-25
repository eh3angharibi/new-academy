import "server-only";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DOCUMENT_MIMES, type UploadDto } from "@/lib/file-types";
import { notFound } from "@/lib/errors";
import { assertAttachableUpload, dropUploads, toUploadDto } from "@/lib/uploads";
import { recordPersonEvent } from "@/modules/person-events/service";
import type { DetailedReportValues } from "./schema";

/** Word (doc / docx) or PDF — checked by the file’s bytes on upload (lib/uploads.ts). */
export const DETAILED_REPORT_MIMES = DOCUMENT_MIMES;

export type DetailedReport = { file: UploadDto | null; attachedAt: string | null };

export async function getDetailedReport(candidateId: string): Promise<DetailedReport> {
  const c = await db.assessmentCandidate.findUnique({
    where: { id: candidateId },
    select: { detailedReport: true, detailedReportAt: true },
  });
  if (!c) throw notFound();
  return {
    file: c.detailedReport ? toUploadDto(c.detailedReport) : null,
    attachedAt: c.detailedReportAt?.toISOString() ?? null,
  };
}

/**
 * Attaches (or removes, `fileId: null`) the detailed report of a candidate (D-818). Independent of
 * the result lock: the narrative report is usually written after finalization. The previous file
 * is deleted; a new file is a confidential event on the person’s timeline.
 */
export async function saveDetailedReport(candidateId: string, v: DetailedReportValues, user: CurrentUser) {
  const c = await db.assessmentCandidate.findUnique({
    where: { id: candidateId },
    select: { personId: true, detailedReportFileId: true, center: { select: { title: true } } },
  });
  if (!c) throw notFound();
  await assertAttachableUpload(user, v.fileId, DETAILED_REPORT_MIMES, "fileId", c.detailedReportFileId);
  if (v.fileId === c.detailedReportFileId) return getDetailedReport(candidateId);
  await db.assessmentCandidate.update({
    where: { id: candidateId },
    data: { detailedReportFileId: v.fileId, detailedReportAt: v.fileId ? new Date() : null },
  });
  await dropUploads([c.detailedReportFileId]);
  if (v.fileId) {
    await recordPersonEvent({
      personId: c.personId,
      kind: "detailed_report_attached",
      occurredAt: new Date(),
      title: `کارنامه‌ی تفصیلی کانون «${c.center.title}» بارگذاری شد`,
      refType: "candidate",
      refId: candidateId,
      confidential: true,
      actorId: user.id,
    });
  }
  return getDetailedReport(candidateId);
}

export async function detailedReportFileId(candidateId: string) {
  const c = await db.assessmentCandidate.findUnique({
    where: { id: candidateId },
    select: { detailedReportFileId: true },
  });
  return c?.detailedReportFileId ?? null;
}
