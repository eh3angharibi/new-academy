import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { listRoleOptions } from "@/modules/users/service";
import { UserForm } from "@/modules/users/ui/user-form";

export const metadata = { title: "کاربر جدید" };

export default async function NewUserPage() {
  await requirePage({ permission: "admin.users" });
  return (
    <>
      <PageHeader title="کاربر جدید" />
      <Card>
        <UserForm mode="create" roles={await listRoleOptions()} />
      </Card>
    </>
  );
}
