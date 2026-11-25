import { notFound } from "next/navigation";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { AppError } from "@/lib/errors";
import { assessorOfUser, getSheet } from "@/modules/assessment-ratings/service";
import { RatingSheetForm, RatingSheetView } from "@/modules/assessment-ratings/ui/rating-sheet";

export const metadata = { title: "برگه‌ی نمره" };

export default async function AssessorSheetPage({ params }: PageProps<"/assessor/candidates/[id]">) {
  const user = await requirePage({ permission: "assessor.panel" });
  const { id } = await params;
  // Not assigned, conflicted or missing → 404 (an assessor never sees others’ candidates).
  const sheet = await assessorOfUser(user.id)
    .then((assessorId) => getSheet(id, assessorId))
    .catch((e) => {
      if (e instanceof AppError) notFound();
      throw e;
    });
  return (
    <>
      <PageHeader
        title={`برگه‌ی نمره‌ی «${sheet.candidate.fullName}»`}
        description={`${sheet.candidate.center.title} · سمت هدف: ${sheet.candidate.target}`}
        actions={
          <LinkButton href="/assessor" variant="outline" icon={<BackIcon />}>
            فهرست افراد
          </LinkButton>
        }
      />
      <Card>
        {sheet.editable ? (
          <RatingSheetForm sheet={sheet} api={`/api/assessor/candidates/${id}/ratings`} back="/assessor" />
        ) : (
          <div className="flex flex-col gap-4">
            <p className="rounded-lg bg-surface-muted p-3 text-sm">{sheet.lockedReason}</p>
            <RatingSheetView sheet={sheet} />
          </div>
        )}
      </Card>
    </>
  );
}
