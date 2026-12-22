import "server-only";
import { logAdminChange } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AppError, badRequest } from "@/lib/errors";
import { getSmsSender, type SmsSender } from "@/lib/sms";
import {
  checkSmsIrTemplate,
  createSmsIrSender,
  defaultSmsIrTemplate,
  hasSmsIrKey,
  smsIrTemplateSchema,
} from "@/lib/sms/smsir";
import { z } from "@/lib/zod";

const key = "smsir.login";
export const settingsSchema = smsIrTemplateSchema.extend({ enabled: z.boolean() }).strict();
export type LoginSmsSettings = z.infer<typeof settingsSchema>;

function usesSmsIrForLogin() {
  const override = process.env.SMS_LOGIN_DRIVER;
  if (override && override !== "smsir") throw new AppError(503, "سرویس پیامک ورود در دسترس نیست");
  return (override || process.env.SMS_DRIVER) === "smsir";
}

async function readSettings(): Promise<LoginSmsSettings> {
  const row = await db.appMeta.findUnique({ where: { key }, select: { value: true } });
  if (!row) return { enabled: true, ...defaultSmsIrTemplate() };
  return settingsSchema.parse(JSON.parse(row.value));
}

export async function loginSmsSender(): Promise<SmsSender> {
  if (!usesSmsIrForLogin()) return getSmsSender();
  const settings = await readSettings();
  if (!settings.enabled) throw new AppError(503, "ارسال کد ورود غیرفعال است؛ با رمز عبور وارد شوید");
  return createSmsIrSender(settings);
}

export async function getLoginSmsSettings() {
  return {
    active: usesSmsIrForLogin(),
    hasKey: hasSmsIrKey(),
    settings: await readSettings(),
  };
}

export async function saveLoginSmsSettings(actor: CurrentUser, settings: LoginSmsSettings) {
  if (!usesSmsIrForLogin()) throw badRequest("ابتدا درگاه SMS.ir را روی سرور فعال کنید");
  // Allow an immediate shutoff even during a provider outage.
  if (settings.enabled) await checkSmsIrTemplate(settings);
  const value = JSON.stringify(settings);
  await db.appMeta.upsert({ where: { key }, create: { key, value }, update: { value } });
  await logAdminChange({
    actor,
    action: "update",
    resource: "sms_settings",
    resourceId: key,
    summary: "تغییر تنظیمات پیامک ورود",
    metadata: settings,
  });
}
