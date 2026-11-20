import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { roleService } from "@/modules/roles/service";
import { RoleForm } from "@/modules/roles/ui/role-form";

export default async function EditRolePage({ params }: PageProps<"/admin/roles/[id]/edit">) {
  const actor = await requirePage({ permission: "admin.roles" });
  const role = await roleService.get(actor, (await params).id).catch(() => null);
  if (!role) notFound();
  return (
    <>
      <PageHeader title={`ویرایش نقش ${role.name}`} />
      <Card>
        <RoleForm role={role} />
      </Card>
    </>
  );
}
