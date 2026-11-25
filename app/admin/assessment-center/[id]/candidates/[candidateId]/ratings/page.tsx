import { notFound } from "next/navigation";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { AppError } from "@/lib/errors";
import { AC_HREF, CANDIDATES_API } from "@/modules/assessment-centers/kinds";
import { candidateItemPage } from "@/modules/assessment-centers/ui/page-context";
import { getSheet } from "@/modules/assessment-ratings/service";
import { RatingSheetForm, RatingSheetView } from "@/modules/assessment-ratings/ui/rating-sheet";

export const metadata = { title: "ثبت نمره‌ی ارزیاب" };

/** Admin entry of an assessor’s sheet (paper forms), `?assessor=<id>`. */
export default async function AdminSheetPage({
  params,
  searchParams,
}: PageProps<"/admin/assessment-center/[id]/candidates/[candidateId]/ratings">) {
  const { id, candidateId } = await params;
  const { assessor } = await searchParams;
  const { center, candidate } = await candidateItemPage(id, candidateId);
  if (typeof assessor !== "string") notFound();
  const sheet = await getSheet(candidate.id, assessor).catch((e) => {
    if (e instanceof AppError) notFound();
    throw e;
  });
  const back = `${AC_HREF}/${center.id}/candidates/${candidate.id}/integration`;
  return (
    <>
      <PageHeader
        title={`نمره‌های ${sheet.assessor.fullName} برای «${sheet.candidate.fullName}»`}
        description={`${center.title} · ثبت توسط کارشناس از روی فرم ارزیاب`}
        actions={
          <LinkButton href={back} variant="outline" icon={<BackIcon />}>
            یکپارچه‌سازی
          </LinkButton>
        }
      />
      <Card>
        {sheet.editable ? (
          <RatingSheetForm
            sheet={sheet}
            api={`${CANDIDATES_API}/${candidate.id}/ratings`}
            back={back}
            onBehalf
          />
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
