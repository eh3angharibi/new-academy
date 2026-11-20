import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import type { CurrentUser } from "./auth/session";

export type AuditAction = "create" | "update" | "delete";

/** Records an admin change. Never throws (an audit failure must not break the operation). */
export async function logAdminChange(entry: {
  actor: Pick<CurrentUser, "id"> | null;
  action: AuditAction;
  resource: string;
  resourceId?: string | null;
  summary?: string | null;
  metadata?: Prisma.InputJsonValue;
}) {
  try {
    await db.adminChangeLog.create({
      data: {
        actorId: entry.actor?.id ?? null,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId ?? null,
        summary: entry.summary ?? null,
        metadata: entry.metadata,
      },
    });
  } catch (e) {
    logger.error("audit.admin_change_failed", e);
  }
}

/** Records a view/export of a sensitive report. */
export async function logReportAccess(entry: {
  actor: CurrentUser;
  reportKey: string;
  action: "view" | "export";
  route?: string;
  metadata?: Prisma.InputJsonValue;
}) {
  try {
    await db.reportAuditLog.create({
      data: {
        actorId: entry.actor.id,
        actorRole: entry.actor.role.slug,
        reportKey: entry.reportKey,
        action: entry.action,
        route: entry.route,
        metadata: entry.metadata,
      },
    });
  } catch (e) {
    logger.error("audit.report_failed", e);
  }
}

/** Shallow diff of two plain records for audit metadata (secrets are masked). */
export function diffForAudit(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): Record<string, { from: unknown; to: unknown }> {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (/password|hash|secret|token/i.test(key)) continue;
    const a = before[key];
    const b = after[key];
    if (JSON.stringify(a) !== JSON.stringify(b)) out[key] = { from: a ?? null, to: b ?? null };
  }
  return out;
}
