# پیشرفت پروژه

| فاز | عنوان                                     | وضعیت                                                        |
| --- | ----------------------------------------- | ------------------------------------------------------------ |
| 0   | اسکلت و پایه‌ها                           | ✅ (به‌جز اجرای تست‌های وابسته به دیتابیس — پایین را ببینید) |
| 1   | احراز هویت، کاربران، نقش‌ها، ممیزی        | ⏳                                                           |
| 2   | فیلدساز پویا                              | ⏳                                                           |
| 3   | دیکشنری‌ها                                | ⏳                                                           |
| 4   | ساختار سازمانی + محدوده                   | ⏳                                                           |
| 5   | منابع انسانی                              | ⏳                                                           |
| 6   | شایستگی‌ها                                | ⏳                                                           |
| 7   | کانون ارزیابی + پنل ارزیاب                | ⏳                                                           |
| 8   | توسعه و یادگیری                           | ⏳                                                           |
| 9   | مخزن استعداد                              | ⏳                                                           |
| 10  | مسیر مدیر، شبکه‌ی قابلیت‌ها، اشتراک محتوا | ⏳                                                           |
| 11  | پنل مشاهده‌گر + ممیزی گزارش‌ها            | ⏳                                                           |
| 12  | مهاجرت داده از Mongo                      | ⏳                                                           |
| 13  | E2E کامل، بازبینی امنیت، استقرار          | ⏳                                                           |

## فاز ۰ — اسکلت (2026-11-20)

**ساخته شد**

- Next.js 16.4 + React 19.3 + TypeScript strict + Tailwind 4، کل UI راست‌چین (`<html lang="fa" dir="rtl">`)، فونت Vazirmatn محلی (`app/fonts`).
- Prisma 7 + PostgreSQL (`prisma/schema.prisma`، `prisma.config.ts`)، مدل پایه‌ی `AppMeta`.
- `lib/`: `env` (اعتبارسنجی env با zod)، `db` (کلاینت یکتا)، `errors` (خطای فارسی + نگاشت Prisma)، `http` (`handle`/`parseBody`/`parseQuery`)، `zod` (پیام فارسی + فیلدسازهای مشترک)، `normalize` (ارقام، موبایل، اعشار، کد ملی)، `date-fa` (تبدیل شمسی/میلادی و قالب‌بندی)، `csv`، `sms` (interface + console + ملی‌پیامک SOAP)، `storage` (interface + محلی، کلید UUID)، `logger`، `api-client`، `notify`.
- `components/ui/`: `Button`/`LoadingButton`/`LinkButton`، `Input`/`Textarea`/`Label`/`Checkbox` با یک کلاس فیلد مشترک، `FormField` + `scrollToFirstError`، `Select` جست‌وجودار (تک/چندانتخابی)، `PersianDatePicker`، `DataTable` (مرتب‌سازی، جست‌وجو، صفحه‌بندی، CSV)، `confirmDialog`، `PageHeader`/`Card`/`Badge`/`DetailList`، `EmptyState`/`ErrorState`/`Spinner`، `icons` (تنها محل انتخاب آیکون؛ import مستقیم lucide با ESLint ممنوع است).
- صفحه‌های خطای یکدست: `not-found`، `error`، `global-error`، `/errors/[400|401|403|404|429|500|502|503|504]`.
- `/api/health` (بررسی اتصال دیتابیس).
- تست: Vitest (پروژه‌های `unit` و `integration` با دیتابیس تستی)، Playwright (دسکتاپ + موبایل، دیتابیس جداگانه‌ی E2E با seed).
- ESLint + Prettier + `tsc --noEmit`، GitHub Actions CI با Postgres 16، `Dockerfile` (standalone) و `docker-compose.yml`.

**وضعیت بررسی‌ها**

- lint ✅ · typecheck ✅ · unit (۴۰ تست) ✅
- integration و E2E: نیاز به `DATABASE_URL` / `DATABASE_URL_TEST` معتبر در `.env` دارند (رمز سرویس PostgreSQL محلی هنوز تنظیم نشده).

**نحوه‌ی اجرا**

```
cp .env.example .env        # و مقادیر را پر کنید
npm install
npx prisma migrate dev      # ساخت جدول‌ها
npm run db:seed
npm run dev                 # http://localhost:3012
npm run check               # lint + typecheck + test + e2e
```
