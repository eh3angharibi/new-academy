"use client";

import Link from "next/link";
import { PasswordField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import { registerSchema, resetPasswordSchema } from "../schema";
import { SendCodeButton } from "./send-code-button";

const toLanding = (res: { redirectTo?: string }) => res.redirectTo ?? "/";

function MobileAndCode({ kind }: { kind: "register" | "reset" }) {
  return (
    <>
      <TextField
        name="mobile"
        label="شماره موبایل"
        required
        dir="ltr"
        inputMode="tel"
        autoComplete="username"
        placeholder="09XXXXXXXXX"
      />
      <SendCodeButton kind={kind} />
      <TextField
        name="code"
        label="کد تأیید"
        required
        dir="ltr"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={5}
      />
    </>
  );
}

const passwordHint = "حداقل ۸ کاراکتر شامل حرف انگلیسی و رقم";

export function RegisterForm() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-center text-lg font-bold">ثبت‌نام</h1>
      <ResourceForm
        schema={registerSchema}
        defaultValues={{
          firstName: "",
          lastName: "",
          mobile: "",
          code: "",
          password: "",
          passwordConfirm: "",
        }}
        action={{ url: "/api/auth/register", method: "POST" }}
        redirectTo={toLanding}
        submitLabel="ثبت‌نام"
        compact
      >
        <FormGrid>
          <TextField name="firstName" label="نام" required autoComplete="given-name" />
          <TextField name="lastName" label="نام خانوادگی" required autoComplete="family-name" />
        </FormGrid>
        <MobileAndCode kind="register" />
        <PasswordField name="password" label="رمز عبور" required hint={passwordHint} />
        <PasswordField name="passwordConfirm" label="تکرار رمز عبور" required />
      </ResourceForm>
      <p className="text-center text-sm">
        حساب دارید؟{" "}
        <Link href="/auth/login" className="text-primary hover:underline">
          ورود
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-center text-lg font-bold">بازیابی رمز عبور</h1>
      <ResourceForm
        schema={resetPasswordSchema}
        defaultValues={{ mobile: "", code: "", password: "", passwordConfirm: "" }}
        action={{ url: "/api/auth/reset-password", method: "POST" }}
        redirectTo={toLanding}
        submitLabel="تغییر رمز عبور"
        compact
      >
        <MobileAndCode kind="reset" />
        <PasswordField name="password" label="رمز عبور جدید" required hint={passwordHint} />
        <PasswordField name="passwordConfirm" label="تکرار رمز عبور جدید" required />
      </ResourceForm>
      <p className="text-center text-sm">
        <Link href="/auth/login" className="text-primary hover:underline">
          بازگشت به ورود
        </Link>
      </p>
    </div>
  );
}
