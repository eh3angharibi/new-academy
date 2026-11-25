import "server-only";
import { notFound } from "next/navigation";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { listMemberships } from "./membership";
import { programService } from "./programs";
import { proposalService } from "./proposals";
import { coreService } from "./service";

export const coreItemPage = (id: string) => organizingItemPage(coreService.get, id);

/** The core in the URL and one of its programs (404 when it belongs to another core). */
export async function programItemPage(coreId: string, programId: string) {
  const { user, item: core } = await coreItemPage(coreId);
  const program = await programService.get(user, programId).catch(() => null);
  if (!program || program.coreId !== core.id) notFound();
  return { user, core, program };
}

/** The core in the URL and one of its proposals. */
export async function proposalItemPage(coreId: string, proposalId: string) {
  const { user, item: core } = await coreItemPage(coreId);
  const proposal = await proposalService.get(user, proposalId).catch(() => null);
  if (!proposal || proposal.coreId !== core.id) notFound();
  return { user, core, proposal };
}

/** The core in the URL and one of its memberships. */
export async function membershipItemPage(coreId: string, membershipId: string) {
  const { item: core } = await coreItemPage(coreId);
  const membership = (await listMemberships(core.id)).find((m) => m.id === membershipId);
  if (!membership) notFound();
  return { core, membership };
}
