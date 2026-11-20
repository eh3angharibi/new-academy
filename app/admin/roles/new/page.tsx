import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { RoleForm } from "@/modules/roles/ui/role-form";

export const metadata = { title: "نقش جدید" };

export default async function NewRolePage() {
  await requirePage({ permission: "admin.roles" });
  return (
    <>
      <PageHeader title="نقش جدید" />
      <Card>
        <RoleForm />
      </Card>
    </>
  );
}
