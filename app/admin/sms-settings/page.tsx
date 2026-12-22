import { PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { getLoginSmsSettings } from "@/modules/sms-settings/service";
import { SmsSettingsForm } from "@/modules/sms-settings/ui/sms-settings-form";

export const metadata = { title: "تنظیمات پیامک" };

export default async function SmsSettingsPage() {
  await requirePage({ superOnly: true });
  const config = await getLoginSmsSettings();
  return (
    <>
      <PageHeader title="تنظیمات پیامک" description="مدیریت ارسال کد یکبارمصرف برای ورود به سامانه" />
      <SmsSettingsForm {...config} />
    </>
  );
}
