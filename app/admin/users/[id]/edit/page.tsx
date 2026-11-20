import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { listRoleOptions, userService } from "@/modules/users/service";
import { UserForm } from "@/modules/users/ui/user-form";

export default async function EditUserPage({ params }: PageProps<"/admin/users/[id]/edit">) {
  const actor = await requirePage({ permission: "admin.users" });
  const user = await userService.get(actor, (await params).id).catch(() => null);
  if (!user) notFound();
  return (
    <>
      <PageHeader title={`ویرایش ${user.fullName}`} />
      <Card>
        <UserForm mode="edit" user={user} roles={await listRoleOptions()} />
      </Card>
    </>
  );
}
