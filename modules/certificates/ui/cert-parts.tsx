import { CheckIcon, WarningIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { certStateOf, EXPIRING_DAYS } from "../kinds";
import type { CertificateDto } from "../schema";
import type { CertCheck } from "../rules";

/** «معتبر» / «منقضی» / … plus «تمدیدشده» when the certificate was renewed. */
export function CertStateBadge({
  cert,
}: {
  cert: Pick<CertificateDto, "state" | "stateLabel" | "renewals">;
}) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Badge tone={certStateOf(cert.state).tone}>{cert.stateLabel}</Badge>
      {cert.renewals > 0 && (
        <Badge tone="info">
          تمدیدشده{cert.renewals > 1 ? ` (${toPersianDigits(cert.renewals)} بار)` : ""}
        </Badge>
      )}
    </span>
  );
}

/** End of validity, with the days left when it is near. */
export function ValidityText({ cert }: { cert: Pick<CertificateDto, "expiresAt" | "daysLeft" | "state"> }) {
  if (!cert.expiresAt) return <>—</>;
  const near = cert.state === "valid" && cert.daysLeft !== null && cert.daysLeft <= EXPIRING_DAYS;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {formatDateFa(cert.expiresAt)}
      {near && <Badge tone="warning">{toPersianDigits(cert.daysLeft!)} روز مانده</Badge>}
    </span>
  );
}

/** Issue prerequisites as a checklist (D-1006). */
export function CheckList({ checks }: { checks: CertCheck[] }) {
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {checks.map((c) => (
        <li key={c.key} className="flex items-start gap-2">
          {c.ok ? (
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-success" />
          ) : (
            <WarningIcon className="mt-0.5 size-4 shrink-0 text-warning" />
          )}
          <span>
            {c.label}
            {c.detail && <span className="text-muted-foreground"> — {c.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
