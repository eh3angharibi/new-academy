import { redirect } from "next/navigation";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import { certificateService } from "@/modules/certificates/service";
import { IssueForm } from "@/modules/certificates/ui/action-forms";
import { CheckList } from "@/modules/certificates/ui/cert-parts";
import { decisionOptions } from "@/modules/governance-decisions/service";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "صدور گواهینامه" };

export default async function IssueCertificatePage({
  params,
}: PageProps<"/admin/organizing/certificates/[id]/issue">) {
  const { item } = await organizingItemPage(certificateService.get, (await params).id);
  const back = `${CERTS_HREF}/${item.id}`;
  if (item.status !== "pending") redirect(back);
  return (
    <OrganizingFormPage
      title={`صدور گواهینامه‌ی ${item.person.fullName} — ${item.family.name} (${item.levelLabel})`}
      backHref={back}
      backLabel="پرونده‌ی گواهینامه"
    >
      <div className="mb-4 rounded-lg border border-border p-3">
        <CheckList checks={item.checks} />
        {item.overrideReason && (
          <p className="mt-2 text-sm text-muted-foreground">دلیل عبور از پیش‌شرط: {item.overrideReason}</p>
        )}
      </div>
      <IssueForm cert={item} decisions={await decisionOptions(item.family.id)} />
    </OrganizingFormPage>
  );
}
