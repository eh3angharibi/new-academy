import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { maxUploadBytes } from "@/lib/uploads";
import { personFormOptions, personService } from "@/modules/people/service";
import { PersonForm } from "@/modules/people/ui/person-form";

export default async function EditPersonPage({ params }: PageProps<"/admin/hr/people/[id]/edit">) {
  const user = await requirePage({ permission: "admin.hr_core" });
  const person = await personService.get(user, (await params).id).catch(() => null);
  if (!person) notFound();
  return (
    <>
      <PageHeader title={`ویرایش ${person.fullName}`} />
      <Card>
        <PersonForm person={person} options={await personFormOptions(person)} maxBytes={maxUploadBytes()} />
      </Card>
    </>
  );
}
