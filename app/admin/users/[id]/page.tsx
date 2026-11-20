import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { EditIcon } from "@/components/ui/icons";
import { Badge, Card, DetailList, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { formatDateTimeFa } from "@/lib/date-fa";
import { userService } from "@/modules/users/service";

export default async function UserShowPage({ params }: PageProps<"/admin/users/[id]">) {
  const actor = await requirePage({ permission: "admin.users" });
  const user = await userService.get(actor, (await params).id).catch(() => null);
  if (!user) notFound();
  return (
    <>
      <PageHeader
        title={user.fullName}
        description="جزئیات کاربر"
        actions={
          <>
            <LinkButton href={`/admin/users/${user.id}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            {actor.id !== user.id && (
              <DeleteButton
                url={`/api/admin/users/${user.id}`}
                what={`کاربر «${user.fullName}»`}
                redirectTo="/admin/users"
                size="md"
              />
            )}
          </>
        }
      />
      <Card>
        <DetailList
          items={[
            { label: "نام", value: user.firstName },
            { label: "نام خانوادگی", value: user.lastName },
            { label: "موبایل", value: <span dir="ltr">{user.mobile}</span> },
            { label: "کد ملی", value: user.nationalId },
            { label: "ایمیل", value: user.email },
            { label: "نقش", value: user.roleName },
            {
              label: "وضعیت",
              value: user.isActive ? (
                <Badge tone="success">فعال</Badge>
              ) : (
                <Badge tone="danger">غیرفعال</Badge>
              ),
            },
            { label: "آخرین ورود", value: formatDateTimeFa(user.lastLoginAt) },
            { label: "تاریخ ایجاد", value: formatDateTimeFa(user.createdAt) },
          ]}
        />
      </Card>
    </>
  );
}
