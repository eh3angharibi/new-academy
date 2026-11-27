import "server-only";
import { notFound } from "next/navigation";
import type { SelectOption } from "@/components/ui/select";
import { requirePage } from "@/lib/access";
import { db } from "@/lib/db";
import { fullName } from "@/lib/utils";
import { maxUploadBytes } from "@/lib/uploads";
import { centerService } from "@/modules/assessment-centers/service";
import { centreContractOptions, contractService } from "../contracts";
import { costService } from "../costs";
import { DEFAULT_SHARE_STATUSES } from "../kinds";

/** Every finance page needs `admin.assessment_finance` (D-1407). */
export const financePage = () => requirePage({ permission: "admin.assessment_finance" });

export async function contractItemPage(id: string) {
  const user = await financePage();
  const item = await contractService.get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}

/** Centres a contract can cover (code — title). */
export async function contractFormOptions() {
  const centers = await db.assessmentCenter.findMany({
    select: { id: true, code: true, title: true },
    orderBy: [{ startDate: { sort: "desc", nulls: "last" } }, { code: "asc" }],
  });
  return {
    centers: centers.map((c) => ({ value: c.id, label: `${c.code} — ${c.title}` })) as SelectOption[],
    maxBytes: maxUploadBytes(),
  };
}

/** The centre in the URL (finance permission) with what its cost form needs. */
export async function costFormPage(centerId: string, costId?: string) {
  const user = await financePage();
  const center = await centerService.get(user, centerId).catch(() => null);
  if (!center) notFound();
  const cost = costId ? await costService.get(user, costId).catch(() => null) : undefined;
  if (costId && (!cost || cost.centerId !== center.id)) notFound();
  const [contracts, candidates] = await Promise.all([
    centreContractOptions(center.id),
    db.assessmentCandidate.findMany({
      where: { centerId: center.id },
      select: { id: true, status: true, person: { select: { firstName: true, lastName: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return {
    user,
    center,
    cost: cost ?? undefined,
    contracts,
    candidates: candidates.map((c) => ({ value: c.id, label: fullName(c.person) })) as SelectOption[],
    /** Pre-selected for a new shared cost: people who took part. */
    defaultShareIds: candidates.filter((c) => DEFAULT_SHARE_STATUSES.includes(c.status)).map((c) => c.id),
  };
}
