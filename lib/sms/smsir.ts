import "server-only";
import { AppError, badRequest } from "@/lib/errors";
import { toEnglishDigits } from "@/lib/normalize";
import { z } from "@/lib/zod";
import type { SmsSender } from "./index";

export const smsIrTemplateSchema = z.object({
  templateId: z
    .string()
    .trim()
    .transform(toEnglishDigits)
    .refine(
      (id) => /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2147483647,
      "شناسه قالب باید یک عدد صحیح مثبت باشد",
    ),
  parameter: z
    .string()
    .trim()
    .regex(/^[a-zA-Z][a-zA-Z0-9_]{0,49}$/, "نام پارامتر را بدون علامت # وارد کنید"),
});
export type SmsIrTemplate = z.infer<typeof smsIrTemplateSchema>;

export function defaultSmsIrTemplate(): SmsIrTemplate {
  return {
    templateId: process.env.SMSIR_TEMPLATE_ID?.trim() ?? "",
    parameter: process.env.SMSIR_CODE_PARAMETER?.trim() || "CODE",
  };
}

export const hasSmsIrKey = () => Boolean(process.env.SMSIR_API_KEY?.trim());

// Only these two fixed endpoints receive the server credential. Never relay an upstream body or error.
async function request(path: "send/verify" | `templates/${number}`, body?: object): Promise<unknown> {
  const key = process.env.SMSIR_API_KEY?.trim();
  if (!key) throw new AppError(503, "کلید دسترسی SMS.ir روی سرور تنظیم نشده است");
  let response: Response;
  let result: { status?: number; data?: unknown } | null;
  try {
    response = await fetch(`https://api.sms.ir/v1/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "X-API-KEY": key, Accept: "application/json", "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    result = await response.json();
  } catch {
    throw new AppError(502, "ارتباط با SMS.ir برقرار نشد؛ دوباره تلاش کنید");
  }
  if (!response.ok || result?.status !== 1) {
    if (response.status === 401 || response.status === 403 || result?.status === 10) {
      throw badRequest("کلید دسترسی یا مجوز اتصال به SMS.ir را بررسی کنید");
    }
    if (response.status === 404 || result?.status === 113) {
      throw badRequest("قالب در SMS.ir پیدا نشد", { templateId: "شناسه قالب را بررسی کنید" });
    }
    throw new AppError(502, "درخواست در SMS.ir پذیرفته نشد");
  }
  return result.data;
}

/** Read-only verification of the account, approval and the single OTP parameter. */
export async function checkSmsIrTemplate({ templateId, parameter }: SmsIrTemplate) {
  const id = Number(templateId);
  const template = z
    .object({
      id: z.number(),
      type: z.number(),
      status: z.number(),
      parameters: z.array(z.object({ name: z.string() })),
    })
    .safeParse(await request(`templates/${id}`));
  if (!template.success || template.data.id !== id) throw badRequest("مشخصات قالب قابل تأیید نیست");
  const { type, status, parameters } = template.data;
  if (type !== 1 || status !== 2) {
    throw badRequest("قالب باید از نوع رمز یکبارمصرف و تأییدشده باشد");
  }
  if (parameters.length !== 1 || parameters[0].name !== parameter) {
    throw badRequest("پارامتر کد با قالب SMS.ir مطابقت ندارد", {
      parameter: "قالب باید دقیقاً یک پارامتر با همین نام داشته باشد",
    });
  }
}

export function createSmsIrSender(template = defaultSmsIrTemplate()): SmsSender {
  const parsed = smsIrTemplateSchema.safeParse(template);
  if (!parsed.success || !hasSmsIrKey()) throw new AppError(503, "تنظیمات سرویس پیامک کامل نیست");
  const { templateId, parameter } = parsed.data;
  return {
    async sendPattern(to, args) {
      if (args.length !== 1 || !/^\d{5}$/.test(args[0])) throw new Error("Invalid OTP parameters");
      const data = await request("send/verify", {
        mobile: to,
        templateId: Number(templateId),
        parameters: [{ name: parameter, value: args[0] }],
      });
      if (!z.object({ messageId: z.number().int().positive() }).safeParse(data).success) {
        throw new AppError(502, "شناسه پیامک از SMS.ir دریافت نشد");
      }
    },
  };
}
