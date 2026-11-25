import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";

/** Shared frame of the organizing module's lists. */
export function OrganizingListPage({
  title,
  description,
  newHref,
  newLabel,
  actions,
  children,
}: {
  title: string;
  description: string;
  newHref?: string;
  newLabel?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            {actions}
            {newHref && (
              <LinkButton href={newHref} icon={<AddIcon />}>
                {newLabel}
              </LinkButton>
            )}
          </>
        }
      />
      <Card>{children}</Card>
    </>
  );
}

/** Shared frame of a create/edit page, with a way back. */
export function OrganizingFormPage({
  title,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  backHref: string;
  backLabel: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageHeader
        title={title}
        actions={
          <LinkButton href={backHref} variant="outline" icon={<BackIcon />}>
            {backLabel}
          </LinkButton>
        }
      />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        {children}
      </Card>
    </>
  );
}

/** A titled card with optional actions (detail pages). */
export function Section({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="mb-0">{title}</CardTitle>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}
