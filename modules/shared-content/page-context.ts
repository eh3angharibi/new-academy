import "server-only";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/access";
import { personOptions } from "@/modules/assignments/service";
import { coreOptions } from "@/modules/cores/service";
import { jobFamilyOptions } from "@/modules/job-families/service";
import type { AudienceOptions } from "./ui/content-form";
import { audienceUnitOptions, getContentDto } from "./service";

export const contentPage = () => requirePage({ permission: "admin.content" });

export async function contentItemPage(id: string) {
  const user = await contentPage();
  const item = await getContentDto(id);
  if (!item) notFound();
  return { user, item };
}

export async function audienceOptions(): Promise<AudienceOptions> {
  const [units, families, people, cores] = await Promise.all([
    audienceUnitOptions(),
    jobFamilyOptions(),
    personOptions(),
    coreOptions(),
  ]);
  return { units, families, people, cores };
}
