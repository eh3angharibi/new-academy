import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { maxUploadBytes } from "@/lib/uploads";
import { personFormOptions } from "@/modules/people/service";
import { PersonForm } from "@/modules/people/ui/person-form";

export const metadata = { title: "فرد جدید" };

export default async function NewPersonPage() {
  await requirePage({ permission: "admin.hr_core" });
  return (
    <>
      <PageHeader title="فرد جدید" />
      <Card>
        <PersonForm options={await personFormOptions()} maxBytes={maxUploadBytes()} />
      </Card>
    </>
  );
}
