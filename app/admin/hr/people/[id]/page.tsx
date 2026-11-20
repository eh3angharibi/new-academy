import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { BackIcon, EditIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { PEOPLE_API, PEOPLE_HREF } from "@/modules/people/constants";
import { personService } from "@/modules/people/service";
import { PersonDetails } from "@/modules/people/ui/person-details";

export default async function PersonShowPage({ params }: PageProps<"/admin/hr/people/[id]">) {
  const user = await requirePage({ permission: "admin.hr_core" });
  const person = await personService.get(user, (await params).id).catch(() => null);
  if (!person) notFound();
  return (
    <>
      <PageHeader
        title={person.fullName}
        description="پروفایل فرد"
        actions={
          <>
            <LinkButton href={PEOPLE_HREF} variant="outline" icon={<BackIcon />}>
              فهرست افراد
            </LinkButton>
            <LinkButton href={`${PEOPLE_HREF}/${person.id}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            <DeleteButton
              url={`${PEOPLE_API}/${person.id}`}
              what={`«${person.fullName}»`}
              redirectTo={PEOPLE_HREF}
              size="md"
            />
          </>
        }
      />
      <Card>
        <PersonDetails person={person} />
      </Card>
    </>
  );
}
