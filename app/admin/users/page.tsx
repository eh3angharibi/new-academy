import { LinkButton } from "@/components/ui/button";
import { AddIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { userService } from "@/modules/users/service";
import { UsersTable } from "@/modules/users/ui/users-table";

export const metadata = { title: "مدیریت کاربران" };

export default async function UsersPage() {
  const user = await requirePage({ permission: "admin.users" });
  const rows = await userService.list(user, new URLSearchParams());
  return (
    <>
      <PageHeader
        title="مدیریت کاربران"
        description="حساب‌های ورود به سامانه و نقش هر کاربر"
        actions={
          <LinkButton href="/admin/users/new" icon={<AddIcon />}>
            کاربر جدید
          </LinkButton>
        }
      />
      <UsersTable rows={rows} />
    </>
  );
}
