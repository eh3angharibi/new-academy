"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { ActiveBadge, DetailList } from "@/components/ui/layout";
import { apiDelete } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import { linkAccountSchema, personAccountApi, type PersonAccountDto } from "../schema";

/**
 * «حساب کاربری پنل شخصی» card body (D-1704): the linked account with unlink, or a form that links
 * the account with a given mobile. Every change is audited on the server.
 */
export function AccountLink({ personId, account }: { personId: string; account: PersonAccountDto | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const unlink = async () => {
    const ok = await confirmDialog({
      title: "قطع اتصال حساب",
      message: "پس از قطع اتصال، این حساب دیگر اطلاعات این فرد را در پنل شخصی نمی‌بیند. ادامه می‌دهید؟",
      confirmText: "قطع اتصال",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      notify.success((await apiDelete<{ message: string }>(personAccountApi(personId))).message);
      router.refresh();
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(false);
    }
  };

  if (account) {
    return (
      <div className="flex flex-col gap-3">
        <DetailList
          items={[
            { label: "نام حساب", value: account.fullName },
            { label: "موبایل", value: <span dir="ltr">{account.mobile}</span> },
            { label: "نقش", value: account.roleName },
            { label: "وضعیت حساب", value: <ActiveBadge active={account.isActive} /> },
          ]}
        />
        <div>
          <Button variant="outline" onClick={unlink} loading={busy}>
            قطع اتصال
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        این پرونده به هیچ حسابی متصل نیست؛ پس از اتصال، صاحب حساب اطلاعات همین پرونده را در پنل شخصی می‌بیند.
      </p>
      <ResourceForm
        schema={linkAccountSchema}
        defaultValues={{ mobile: "" }}
        action={{ url: personAccountApi(personId), method: "PUT" }}
        submitLabel="اتصال حساب"
      >
        <TextField
          name="mobile"
          label="موبایل حساب کاربری"
          required
          dir="ltr"
          inputMode="tel"
          hint="حسابی که با این شماره ثبت شده است"
          className="max-w-xs"
        />
      </ResourceForm>
    </div>
  );
}
