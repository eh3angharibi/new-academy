import Link from "next/link";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { Badge, Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { toPersianDigits } from "@/lib/normalize";
import { PERSON_VOCABULARY_KINDS, vocabularyHref } from "@/modules/person-vocabulary/kinds";
import { vocabularyCounts } from "@/modules/person-vocabulary/service";

export const metadata = { title: "واژگان فرد و استخدام" };

export default async function PersonVocabularyHubPage() {
  await requirePage({ permission: "admin.person_vocabulary" });
  const counts = await vocabularyCounts();
  return (
    <>
      <PageHeader
        title="واژگان فرد و استخدام"
        description="مقادیر قابل انتخاب در پروفایل افراد، فرم‌ها و گزارش‌ها: جنسیت، وضعیت تأهل، نوع قرارداد، تحصیلات، رشته، دانشگاه، نوع دانشگاه، روش جذب، استان و شهرستان."
      />
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {PERSON_VOCABULARY_KINDS.map((k) => {
          const c = counts[k.key];
          return (
            <li key={k.key}>
              <Link href={vocabularyHref(k)} className="group block h-full">
                <Card className="flex h-full items-center gap-3 transition group-hover:border-primary/60 group-hover:shadow-md">
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="text-base font-semibold">{k.listTitle}</span>
                    <span className="text-sm text-muted-foreground">{k.description}</span>
                    <span className="mt-1 flex gap-1">
                      {c.total === 0 ? (
                        <Badge tone="warning">هنوز مقداری تعریف نشده</Badge>
                      ) : (
                        <>
                          <Badge tone="primary">{toPersianDigits(c.total)} مقدار</Badge>
                          {c.total > c.active && <Badge>{toPersianDigits(c.total - c.active)} غیرفعال</Badge>}
                        </>
                      )}
                    </span>
                  </span>
                  <ChevronLeftIcon
                    className="size-5 text-muted-foreground group-hover:text-primary"
                    aria-hidden
                  />
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
