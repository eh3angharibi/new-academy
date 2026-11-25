import "server-only";
import { db } from "@/lib/db";
import { formatDateFa, todayDate } from "@/lib/date-fa";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { toPersianDigits } from "@/lib/normalize";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import { modelStatusOf, pickModel, scopesCollide, type ModelSeat } from "./rules";
import type { CoverageRow, ModelStatusAction } from "./schema";
import { getModelDto } from "./service";

const label = (m: { name: string; version: number }) => `«${m.name}» نسخه‌ی ${toPersianDigits(m.version)}`;

/**
 * Status changes (D-804):
 * - approve: draft → approved. Fails when another approved model of another lineage has the same
 *   scope; the lineage's previously approved version is archived in the same transaction.
 * - archive: approved → archived (no longer resolved for new assessments).
 * - new_version: copies an approved/archived version into a new draft (one open draft per lineage).
 * Returns the id the client should show next.
 */
export async function changeModelStatus(id: string, a: ModelStatusAction): Promise<string> {
  const m = await db.competencyModel.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!m) throw notFound();
  const status = modelStatusOf(m.status).value;

  if (a.action === "approve") {
    if (status !== "draft") throw conflict("فقط پیش‌نویس تأیید می‌شود");
    if (!m.items.length) throw badRequest("مدل بدون شایستگی تأیید نمی‌شود");
    const approved = await db.competencyModel.findMany({
      where: { status: "approved", lineageId: { not: m.lineageId } },
      select: { name: true, version: true, familyId: true, levels: true, entryPathId: true },
    });
    const clash = approved.find((o) => scopesCollide(o, m));
    if (clash) {
      throw conflict(
        `مدل تأییدشده‌ی ${label(clash)} همین گروه شغلی، سطح و نحوه‌ی ورود را پوشش می‌دهد؛ ابتدا آن را بایگانی یا دامنه‌ی یکی را اصلاح کنید`,
      );
    }
    await db.$transaction([
      db.competencyModel.updateMany({
        where: { lineageId: m.lineageId, status: "approved" },
        data: { status: "archived" },
      }),
      db.competencyModel.update({
        where: { id },
        data: {
          status: "approved",
          approvedAt: a.approvedAt ?? todayDate(),
          approvalRef: a.approvalRef?.trim() || null,
        },
      }),
    ]);
    return id;
  }

  if (a.action === "archive") {
    if (status !== "approved") throw conflict("فقط مدل تأییدشده بایگانی می‌شود");
    await db.competencyModel.update({ where: { id }, data: { status: "archived" } });
    return id;
  }

  if (status === "draft") throw conflict("از پیش‌نویس نسخه‌ی جدید ساخته نمی‌شود؛ همان را ویرایش کنید");
  const lineage = await db.competencyModel.findMany({
    where: { lineageId: m.lineageId },
    select: { id: true, version: true, status: true, name: true },
    orderBy: { version: "desc" },
  });
  const draft = lineage.find((v) => v.status === "draft");
  if (draft) throw conflict(`پیش‌نویس ${label(draft)} از همین مدل باز است؛ همان را ویرایش کنید`);
  const created = await db.competencyModel.create({
    data: {
      lineageId: m.lineageId,
      version: lineage[0]!.version + 1,
      name: m.name,
      familyId: m.familyId,
      levels: m.levels,
      entryPathId: m.entryPathId,
      description: m.description,
      items: {
        create: m.items.map(({ competencyId, expectedScore, weight, isRequired, sortOrder }) => ({
          competencyId,
          expectedScore,
          weight,
          isRequired,
          sortOrder,
        })),
      },
    },
  });
  return created.id;
}

/** Audit summary of a status change. */
export function statusSummary(
  dto: { name: string; version: number; approvedAt: string | null },
  a: ModelStatusAction,
) {
  if (a.action === "approve") return `تأیید ${label(dto)} (${formatDateFa(dto.approvedAt)})`;
  if (a.action === "archive") return `بایگانی ${label(dto)}`;
  return `نسخه‌ی جدید ${label(dto)}`;
}

const approvedScopes = () =>
  db.competencyModel.findMany({
    where: { status: "approved" },
    select: {
      id: true,
      name: true,
      version: true,
      familyId: true,
      levels: true,
      entryPathId: true,
      _count: { select: { items: true } },
    },
  });

/**
 * The approved model that sets expectations for a seat (D-805): the most specific of the entry
 * path's own model, the family's model and the general one. Used by assessment candidates (7b),
 * which store the resolved id as a snapshot.
 */
export async function resolveCompetencyModel(seat: ModelSeat) {
  const id = await resolveCompetencyModelId(seat);
  return id ? getModelDto(id) : null;
}

/** Id of the approved model for a seat (null when none covers it). */
export async function resolveCompetencyModelId(seat: ModelSeat): Promise<string | null> {
  return pickModel(await approvedScopes(), seat)?.id ?? null;
}

/** Which approved model applies to every active job family × level (optionally for one entry path). */
export async function modelCoverage(entryPathId: string | null): Promise<CoverageRow[]> {
  const [families, approved] = await Promise.all([
    db.jobFamily.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    approvedScopes(),
  ]);
  return families.map((f) => ({
    familyId: f.id,
    familyName: f.name,
    cells: MANAGEMENT_LEVELS.map(({ value: level }) => {
      const m = pickModel(approved, { familyId: f.id, level, entryPathId });
      return {
        level,
        model: m ? { id: m.id, name: m.name, version: m.version, items: m._count.items } : null,
      };
    }),
  }));
}
