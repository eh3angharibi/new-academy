import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { AC_HREF, AC_TITLE } from "../kinds";

/** Shared frame of the centre’s bank lists (assessors, tools, quality criteria). */
export function BankListPage({
  title,
  description,
  newHref,
  newLabel,
  children,
}: {
  title: string;
  description: string;
  newHref: string;
  newLabel: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <LinkButton href={AC_HREF} variant="outline" icon={<BackIcon />}>
              {AC_TITLE}
            </LinkButton>
            <LinkButton href={newHref} icon={<AddIcon />}>
              {newLabel}
            </LinkButton>
          </>
        }
      />
      <Card>{children}</Card>
    </>
  );
}

/** Shared frame of a bank create/edit page. */
export function BankFormPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        {children}
      </Card>
    </>
  );
}
