import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { EditIcon } from "@/components/ui/icons";
import { Badge, Card, CardTitle, DetailList, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { toPersianDigits } from "@/lib/normalize";
import { PERMISSION_GROUP_LABELS, PERMISSIONS } from "@/lib/permissions";
import { roleService } from "@/modules/roles/service";

export default async function RoleShowPage({ params }: PageProps<"/admin/roles/[id]">) {
  const actor = await requirePage({ permission: "admin.roles" });
  const role = await roleService.get(actor, (await params).id).catch(() => null);
  if (!role) notFound();
  const granted = PERMISSIONS.filter((p) => role.permissionKeys.includes(p.key));
  return (
    <>
      <PageHeader
        title={role.name}
        description="جزئیات نقش"
        actions={
          <>
            <LinkButton href={`/admin/roles/${role.id}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            {!role.isSystem && (
              <DeleteButton
                url={`/api/admin/roles/${role.id}`}
                what={`نقش «${role.name}»`}
                redirectTo="/admin/roles"
                size="md"
              />
            )}
          </>
        }
      />
      <div className="flex flex-col gap-4">
        <Card>
          <DetailList
            items={[
              { label: "شناسه", value: <code dir="ltr">{role.slug}</code> },
              { label: "تعداد کاربران", value: toPersianDigits(role.userCount) },
              { label: "نوع", value: role.isSystem ? "سیستمی" : "سفارشی" },
              { label: "وضعیت", value: role.isActive ? "فعال" : "غیرفعال" },
              { label: "توضیحات", value: role.description },
            ]}
          />
        </Card>
        <Card>
          <CardTitle>مجوزها</CardTitle>
          {granted.length === 0 ? (
            <p className="text-sm text-muted-foreground">هیچ مجوزی به این نقش داده نشده است.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {granted.map((p) => (
                <li key={p.key}>
                  <Badge tone="primary">
                    {PERMISSION_GROUP_LABELS[p.group]} — {p.label}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
