import type { ReactNode } from "react";
import { toPersianDigits } from "@/lib/normalize";
import { LinkButton } from "./ui/button";
import { HomeIcon } from "./ui/icons";

export const ERROR_CODES = {
  400: {
    title: "درخواست نامعتبر",
    description: "درخواست ارسال‌شده قابل پردازش نیست. اطلاعات را بررسی کنید.",
  },
  401: { title: "نیاز به ورود", description: "برای دیدن این صفحه ابتدا وارد حساب کاربری خود شوید." },
  403: { title: "دسترسی غیرمجاز", description: "شما مجوز دسترسی به این بخش را ندارید." },
  404: { title: "صفحه یافت نشد", description: "صفحه‌ای که دنبال آن هستید وجود ندارد یا جابه‌جا شده است." },
  429: {
    title: "درخواست‌های زیاد",
    description: "تعداد درخواست‌ها بیش از حد مجاز است؛ چند لحظه بعد دوباره تلاش کنید.",
  },
  500: { title: "خطای سرور", description: "مشکلی در سرور رخ داد. لطفاً کمی بعد دوباره تلاش کنید." },
  502: { title: "خطای دروازه", description: "پاسخ نامعتبری از سرویس بالادستی دریافت شد." },
  503: { title: "سرویس در دسترس نیست", description: "سامانه موقتاً در دسترس نیست؛ به‌زودی برمی‌گردیم." },
  504: { title: "پایان مهلت پاسخ", description: "پاسخ سرور بیش از حد طول کشید. دوباره تلاش کنید." },
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;

export function isErrorCode(n: number): n is ErrorCode {
  return n in ERROR_CODES;
}

/** One consistent design for every error status page. */
export function ErrorPage({ code, action }: { code: ErrorCode; action?: ReactNode }) {
  const info = ERROR_CODES[code];
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="text-7xl font-black text-primary/20 tabular-nums" aria-hidden>
          {toPersianDigits(code)}
        </span>
        <h1 className="text-2xl font-bold">{info.title}</h1>
        <p className="leading-7 text-muted-foreground">{info.description}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {action}
          {code === 401 ? (
            <LinkButton href="/auth/login">ورود به سامانه</LinkButton>
          ) : (
            <LinkButton href="/" variant="outline" icon={<HomeIcon />}>
              بازگشت به صفحه‌ی اصلی
            </LinkButton>
          )}
        </div>
      </div>
    </main>
  );
}
