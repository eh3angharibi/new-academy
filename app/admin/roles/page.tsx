import { LinkButton } from "@/components/ui/button";
import { AddIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { roleService } from "@/modules/roles/service";
import { RolesTable } from "@/modules/roles/ui/roles-table";

export const metadata = { title: "نقش‌ها و دسترسی" };

export default async function RolesPage() {
  const user = await requirePage({ permission: "admin.roles" });
  const rows = await roleService.list(user, new URLSearchParams());
  return (
    <>
      <PageHeader
        title="نقش‌ها و دسترسی"
        description="هر نقش مجموعه‌ای از مجوزهای دسترسی به بخش‌های سامانه است"
        actions={
          <LinkButton href="/admin/roles/new" icon={<AddIcon />}>
            نقش جدید
          </LinkButton>
        }
      />
      <RolesTable rows={rows} />
    </>
  );
}
