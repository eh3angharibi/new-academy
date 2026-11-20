"use client";

import Link from "next/link";
import { useState } from "react";
import { PasswordField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { cn } from "@/lib/utils";
import { loginSchema, otpLoginSchema } from "../schema";
import { SendCodeButton } from "./send-code-button";

const toLanding = (res: { redirectTo?: string }) => res.redirectTo ?? "/";

export function LoginForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"password" | "otp">("password");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-center text-lg font-bold">ورود به سامانه</h1>
      <div role="tablist" className="grid grid-cols-2 rounded-lg bg-surface-muted p-1 text-sm">
        {(
          [
            ["password", "با رمز عبور"],
            ["otp", "با کد یکبارمصرف"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => setMode(key)}
            className={cn("rounded-md py-2", mode === key && "bg-surface font-medium shadow-sm")}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "password" ? (
        <ResourceForm
          key="password"
          schema={loginSchema}
          defaultValues={{ mobile: "", password: "", next }}
          action={{ url: "/api/auth/login", method: "POST" }}
          redirectTo={toLanding}
          submitLabel="ورود"
          compact
        >
          <TextField
            name="mobile"
            label="شماره موبایل"
            required
            dir="ltr"
            inputMode="tel"
            autoComplete="username"
            placeholder="09XXXXXXXXX"
          />
          <PasswordField name="password" label="رمز عبور" required autoComplete="current-password" />
        </ResourceForm>
      ) : (
        <ResourceForm
          key="otp"
          schema={otpLoginSchema}
          defaultValues={{ mobile: "", code: "", next }}
          action={{ url: "/api/auth/otp-login", method: "POST" }}
          redirectTo={toLanding}
          submitLabel="ورود"
          compact
        >
          <TextField
            name="mobile"
            label="شماره موبایل"
            required
            dir="ltr"
            inputMode="tel"
            autoComplete="username"
            placeholder="09XXXXXXXXX"
          />
          <SendCodeButton kind="login" />
          <TextField
            name="code"
            label="کد تأیید"
            required
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={5}
          />
        </ResourceForm>
      )}

      <div className="flex justify-between text-sm">
        <Link href="/auth/forgot-password" className="text-primary hover:underline">
          فراموشی رمز عبور
        </Link>
        <Link href="/auth/register" className="text-primary hover:underline">
          ثبت‌نام
        </Link>
      </div>
    </div>
  );
}
