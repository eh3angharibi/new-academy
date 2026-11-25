import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { COMPETENCIES_HREF } from "@/modules/competencies/constants";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { RATING_SCALES_HREF, RATING_SCALES_TITLE } from "@/modules/rating-scales/constants";
import { ratingScaleService } from "@/modules/rating-scales/service";
import { RatingScaleTable } from "@/modules/rating-scales/ui/scale-table";

export const metadata = { title: RATING_SCALES_TITLE };

export default async function RatingScalesPage() {
  const user = await competenciesPage();
  const rows = await ratingScaleService.list(user, new URLSearchParams());
  return (
    <>
      <PageHeader
        title={RATING_SCALES_TITLE}
        description="سطوح کیفی (مثل مقدماتی، متوسط، پیشرفته) و بازه‌ی نمره‌ی هر سطح؛ هر شایستگی یک مقیاس دارد و بقیه از مقیاس پیش‌فرض استفاده می‌کنند"
        actions={
          <>
            <LinkButton href={COMPETENCIES_HREF} variant="outline" icon={<BackIcon />}>
              شایستگی‌ها
            </LinkButton>
            <LinkButton href={`${RATING_SCALES_HREF}/new`} icon={<AddIcon />}>
              مقیاس جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <RatingScaleTable rows={rows} />
      </Card>
    </>
  );
}
