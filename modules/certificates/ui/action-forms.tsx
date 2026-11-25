"use client";

import { DateField, SelectField, TextareaField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { isoDate, todayDate } from "@/lib/date-fa";
import { CERTS_API, CERTS_HREF, type CertAction } from "../kinds";
import { actionSchema, issueSchema, type CertificateDto, type SourceOption } from "../schema";

/** Issue a pending certificate: decision + date (D-1010). */
export function IssueForm({ cert, decisions }: { cert: CertificateDto; decisions: SelectOption[] }) {
  const back = `${CERTS_HREF}/${cert.id}`;
  return (
    <ResourceForm
      schema={issueSchema}
      defaultValues={{ decisionId: cert.decision?.id ?? "", issuedAt: isoDate(todayDate()) ?? "" }}
      action={{ url: `${CERTS_API}/${cert.id}/issue`, method: "POST" }}
      redirectTo={back}
      cancelHref={back}
      submitLabel="صدور گواهینامه"
    >
      <FormGrid>
        <SelectField name="decisionId" label="مصوبه‌ی صدور" required options={decisions} />
        <DateField
          name="issuedAt"
          label="تاریخ صدور"
          required
          hint="اعتبار سه سال از همین تاریخ است؛ شماره خودکار داده می‌شود"
        />
      </FormGrid>
    </ResourceForm>
  );
}

const HINTS: Record<CertAction, string> = {
  renewed: "اعتبار سه سال دیگر از پایان اعتبار فعلی (یا از تاریخ تمدید اگر گذشته باشد) ادامه می‌یابد.",
  upgraded:
    "گواهینامه‌ی فعلی بسته و گواهینامه‌ی تازه یک سطح بالاتر با اعتبار سه‌ساله از این تاریخ صادر می‌شود.",
  downgraded:
    "گواهینامه‌ی فعلی بسته و گواهینامه‌ی تازه یک سطح پایین‌تر با اعتبار سه‌ساله از این تاریخ صادر می‌شود.",
  revoked: "گواهینامه از این تاریخ باطل می‌شود و عضویت در هسته پایان می‌یابد.",
};

/** Renew, upgrade, downgrade or revoke (D-1005, D-1010). */
export function ActionForm({
  cert,
  kind,
  label,
  decisions,
  sources,
}: {
  cert: CertificateDto;
  kind: CertAction;
  label: string;
  decisions: SelectOption[];
  sources: SourceOption[];
}) {
  const back = `${CERTS_HREF}/${cert.id}`;
  return (
    <ResourceForm
      schema={actionSchema}
      defaultValues={{
        kind,
        occurredAt: isoDate(todayDate()) ?? "",
        decisionId: "",
        candidateId: "",
        reason: "",
        note: "",
      }}
      action={{ url: `${CERTS_API}/${cert.id}/actions`, method: "POST" }}
      redirectTo={(res) => `${CERTS_HREF}/${res.item?.id ?? cert.id}`}
      cancelHref={back}
      submitLabel={`ثبت ${label}`}
    >
      <p className="text-sm leading-7 text-muted-foreground">{HINTS[kind]}</p>
      <FormGrid>
        <SelectField name="decisionId" label="مصوبه" required options={decisions} />
        <DateField name="occurredAt" label="تاریخ" required />
      </FormGrid>
      {kind === "upgraded" && (
        <SelectField
          name="candidateId"
          label="نتیجه‌ی کانون در سطح بالاتر"
          options={sources}
          hint="طبق D-1005 ارتقا بر نتیجه‌ی نهایی‌شده‌ی کانون در سطح بالاتر استوار است"
        />
      )}
      <TextareaField
        name="reason"
        label={kind === "revoked" ? "علت ابطال" : "علت"}
        required={kind === "revoked"}
        rows={2}
      />
      <TextareaField name="note" label="توضیحات" rows={2} />
    </ResourceForm>
  );
}
