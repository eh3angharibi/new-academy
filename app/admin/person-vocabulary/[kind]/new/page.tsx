import type { Metadata } from "next";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { vocabularyKindByPath } from "@/modules/person-vocabulary/kinds";
import { parentSelectOptions, vocabularyPage } from "@/modules/person-vocabulary/ui/page-context";
import { VocabularyForm } from "@/modules/person-vocabulary/ui/vocabulary-form";

export async function generateMetadata({
  params,
}: PageProps<"/admin/person-vocabulary/[kind]/new">): Promise<Metadata> {
  return { title: vocabularyKindByPath((await params).kind)?.newTitle ?? "مقدار جدید" };
}

export default async function NewVocabularyPage({
  params,
}: PageProps<"/admin/person-vocabulary/[kind]/new">) {
  const { kind } = await vocabularyPage((await params).kind);
  return (
    <>
      <PageHeader
        title={kind.newTitle}
        description="مقدار ثبت‌شده در فرم‌های بعدی و گزارش‌ها با همین عنوان نمایش داده می‌شود."
      />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <VocabularyForm kindKey={kind.key} parentOptions={await parentSelectOptions(kind)} />
      </Card>
    </>
  );
}
