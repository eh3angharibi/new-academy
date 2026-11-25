import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { MODELS_HREF, MODELS_TITLE } from "@/modules/competency-models/rules";
import { ModelActions } from "@/modules/competency-models/ui/model-actions";
import { ModelFacts, ModelItems, versionText } from "@/modules/competency-models/ui/model-parts";
import { modelItemPage } from "@/modules/competency-models/ui/page-context";

export default async function CompetencyModelPage({ params }: PageProps<"/admin/competencies/models/[id]">) {
  const { item } = await modelItemPage((await params).id);
  return (
    <>
      <PageHeader
        title={item.name}
        description={`مدل شایستگی · ${versionText(item)} · ${item.statusLabel}`}
        actions={
          <>
            <LinkButton href={MODELS_HREF} variant="outline" icon={<BackIcon />}>
              {MODELS_TITLE}
            </LinkButton>
            <ModelActions m={item} />
          </>
        }
      />
      <Card>
        <ModelFacts m={item} />
      </Card>
      <Card className="mt-4">
        <CardTitle>شایستگی‌ها و نمره‌ی مورد انتظار</CardTitle>
        <ModelItems m={item} />
      </Card>
    </>
  );
}
