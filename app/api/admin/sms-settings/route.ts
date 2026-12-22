import { requireAccess } from "@/lib/access";
import { handle, ok, parseBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { checkSmsIrTemplate } from "@/lib/sms/smsir";
import { saveLoginSmsSettings, settingsSchema } from "@/modules/sms-settings/service";

// Both actions can contact the provider. POST checks the draft without changing any settings.
async function readRequest(req: Request) {
  const actor = await requireAccess(req, { superOnly: true });
  rateLimit(`sms-settings:${actor.id}`, 20, 60_000);
  return { actor, settings: await parseBody(req, settingsSchema) };
}

export const POST = handle(async (req: Request) => {
  const { settings } = await readRequest(req);
  await checkSmsIrTemplate(settings);
  return ok({ message: "اتصال برقرار است و قالب تأییدشده با پارامتر کد مطابقت دارد." });
});

export const PUT = handle(async (req: Request) => {
  const { actor, settings } = await readRequest(req);
  await saveLoginSmsSettings(actor, settings);
  return ok({ message: "تنظیمات پیامک ورود ذخیره شد.", settings });
});
