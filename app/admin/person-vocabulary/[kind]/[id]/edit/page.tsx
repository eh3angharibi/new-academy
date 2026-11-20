import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { parentSelectOptions, vocabularyItemPage } from "@/modules/person-vocabulary/ui/page-context";
import { VocabularyForm } from "@/modules/person-vocabulary/ui/vocabulary-form";

export default async function EditVocabularyPage({
  params,
}: PageProps<"/admin/person-vocabulary/[kind]/[id]/edit">) {
  const p = await params;
  const { kind, item } = await vocabularyItemPage(p.kind, p.id);
  return (
    <>
      <PageHeader title={`ویرایش ${kind.label} «${item.name}»`} />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <VocabularyForm
          kindKey={kind.key}
          item={item}
          parentOptions={await parentSelectOptions(kind, item.parentId)}
        />
      </Card>
    </>
  );
}
