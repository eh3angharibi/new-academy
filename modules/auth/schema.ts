import { z, zMobile, zText } from "@/lib/zod";

export const OTP_KIND = { register: 1, reset: 2, login: 3 } as const;
export type OtpKindName = keyof typeof OTP_KIND;

export const zPassword = () =>
  z
    .string()
    .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد")
    .max(128)
    .regex(/[A-Za-z]/, "رمز عبور باید حداقل یک حرف انگلیسی داشته باشد")
    .regex(/\d/, "رمز عبور باید حداقل یک رقم داشته باشد");

const zOtpCode = () =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).trim() : v),
    z.string().regex(/^\d{5}$/, "کد تأیید باید ۵ رقم باشد"),
  );

export const loginSchema = z.object({
  mobile: zMobile(),
  password: z.string().min(1, "رمز عبور را وارد کنید"),
  next: z.string().optional(),
});

export const otpRequestSchema = z.object({
  mobile: zMobile(),
  kind: z.enum(["register", "reset", "login"]),
});

export const otpLoginSchema = z.object({
  mobile: zMobile(),
  code: zOtpCode(),
  next: z.string().optional(),
});

export const registerSchema = z
  .object({
    firstName: zText(100),
    lastName: zText(100),
    mobile: zMobile(),
    code: zOtpCode(),
    password: zPassword(),
    passwordConfirm: z.string(),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "تکرار رمز عبور مطابقت ندارد",
  });

export const resetPasswordSchema = z
  .object({
    mobile: zMobile(),
    code: zOtpCode(),
    password: zPassword(),
    passwordConfirm: z.string(),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "تکرار رمز عبور مطابقت ندارد",
  });

export type LoginInput = z.input<typeof loginSchema>;
export type RegisterInput = z.input<typeof registerSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
