import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { BackIcon, EditIcon } from "@/components/ui/icons";
import { Badge, Card, DetailList, PageHeader } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { vocabularyHref, vocabularyParentKind } from "@/modules/person-vocabulary/kinds";
import { vocabularyItemPage } from "@/modules/person-vocabulary/ui/page-context";

export default async function VocabularyShowPage({
  params,
}: PageProps<"/admin/person-vocabulary/[kind]/[id]">) {
  const p = await params;
  const { kind, item } = await vocabularyItemPage(p.kind, p.id);
  const parent = vocabularyParentKind(kind);
  return (
    <>
      <PageHeader
        title={item.name}
        description={`جزئیات ${kind.label}`}
        actions={
          <>
            <LinkButton href={vocabularyHref(kind)} variant="outline" icon={<BackIcon />}>
              {kind.listTitle}
            </LinkButton>
            <LinkButton href={vocabularyHref(kind, item.id, "edit")} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            <DeleteButton
              url={`/api/admin/person-vocabulary/${item.id}`}
              what={`${kind.label} «${item.name}»`}
              redirectTo={vocabularyHref(kind)}
              size="md"
            />
          </>
        }
      />
      <Card>
        <DetailList
          items={[
            { label: "نوع", value: kind.label },
            { label: "نام", value: item.name },
            ...(parent ? [{ label: parent.label, value: item.parentName }] : []),
            { label: "ترتیب نمایش", value: toPersianDigits(item.sortOrder) },
            {
              label: "وضعیت",
              value: item.isActive ? (
                <Badge tone="success">فعال</Badge>
              ) : (
                <Badge tone="danger">غیرفعال</Badge>
              ),
            },
            { label: "تاریخ ایجاد", value: formatDateTimeFa(item.createdAt) },
            { label: "آخرین ویرایش", value: formatDateTimeFa(item.updatedAt) },
          ]}
        />
      </Card>
    </>
  );
}
