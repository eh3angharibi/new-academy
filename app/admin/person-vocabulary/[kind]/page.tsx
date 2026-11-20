import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { vocabularyHref, vocabularyKindByPath } from "@/modules/person-vocabulary/kinds";
import { personVocabularyService } from "@/modules/person-vocabulary/service";
import { vocabularyPage } from "@/modules/person-vocabulary/ui/page-context";
import { VocabularyTable } from "@/modules/person-vocabulary/ui/vocabulary-table";

export async function generateMetadata({
  params,
}: PageProps<"/admin/person-vocabulary/[kind]">): Promise<Metadata> {
  return { title: vocabularyKindByPath((await params).kind)?.listTitle ?? "واژگان فرد و استخدام" };
}

export default async function VocabularyListPage({ params }: PageProps<"/admin/person-vocabulary/[kind]">) {
  const { user, kind } = await vocabularyPage((await params).kind);
  const rows = await personVocabularyService.list(user, new URLSearchParams({ kind: kind.key }));
  return (
    <>
      <PageHeader
        title={kind.listTitle}
        description={kind.description}
        actions={
          <>
            <LinkButton href="/admin/person-vocabulary" variant="outline" icon={<BackIcon />}>
              همه‌ی واژگان
            </LinkButton>
            <LinkButton href={vocabularyHref(kind, "new")} icon={<AddIcon />}>
              {kind.newTitle}
            </LinkButton>
          </>
        }
      />
      <Card>
        <CardTitle>فهرست</CardTitle>
        <VocabularyTable kindKey={kind.key} rows={rows} />
      </Card>
    </>
  );
}
