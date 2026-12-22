# مرکز رشد و توسعه

سامانه‌ی مدیریت استعداد و توسعه‌ی منابع انسانی (بازنویسی با Next.js، TypeScript و PostgreSQL).

## راه‌اندازی توسعه

1. Node.js 22 و PostgreSQL 16+ (یا `docker compose up -d postgres`).
2. `cp .env.example .env` و پر کردن `DATABASE_URL`، `DATABASE_URL_TEST` و `JWT_SECRET`.
3. `npm install` → `npx prisma migrate dev` → `npm run db:seed` → `npm run dev` (پورت 3012).

## اجرای سریع برای استفاده‌ی روزمره

`start-dev.bat` حالت توسعه است (کامپایل لحظه‌ای، برای برنامه‌نویسی) و ۳ تا ۵ برابر کندتر است. برای کار روزمره
`start-prod.bat` را اجرا کنید: نسخه‌ی production را می‌سازد (حدود یک دقیقه) و روی همان پورت 3012 اجرا می‌کند.
`start-prod.bat nobuild` همان build قبلی را بدون ساخت دوباره بالا می‌آورد (تغییرات تازه‌ی کد را نمی‌گیرد).
هر دو از پورت 3012 استفاده می‌کنند؛ هم‌زمان فقط یکی را باز کنید (D-2002).

## جداسازی داده و اجرای عملیاتی

- تست یکپارچه همه‌ی جدول‌های برنامه را خالی می‌کند. فقط از پایگاه دورریختنی با پسوند `_test` استفاده کنید. Playwright پایگاه جداگانه با پسوند `_e2e` را از نو مقداردهی می‌کند. پسوند به‌تنهایی تضمین جداسازی نیست. کاربر پایگاه تست نباید به داده‌های واقعی دسترسی داشته باشد.
- قبل از `npm run db:seed` در محیط عملیاتی، حالت production و مشخصات حساب مدیر اولیه را تعیین کنید. اجرای seed در حالت development یا test حساب‌های نمایشی را هم می‌سازد و به‌روز می‌کند. اجرای production حساب‌های نمایشی قبلی را حذف نمی‌کند.
- در production برای ثبت‌نام، ورود پیامکی و بازیابی رمز به درگاه پیامک پیکربندی‌شده نیاز است. شبیه‌ساز در production فقط برای پایگاه اختصاصی Playwright فعال است. نشانی عمومی HTTPS را قبل از build تنظیم کنید.
- در محیط مقصد، دسترسی نوشتن در محل پایدار فایل‌ها را با همان کاربر اجرای برنامه بررسی کنید. پس از تهیه‌ی پشتیبان و پیش از پذیرش ترافیک، مهاجرت‌ها را با `npm run db:deploy` اعمال کنید. پاسخ موفق `/api/health` فقط اتصال به پایگاه را بررسی می‌کند.

## پیامک ورود با SMS.ir

برای ارسال واقعی کد ورود، در `.env.local` یا محیط اجرای سرور مقدار `SMS_LOGIN_DRIVER=smsir` را تنظیم کنید. کلید را فقط در `SMSIR_API_KEY`، شناسه قالب رمز یکبارمصرف را در `SMSIR_TEMPLATE_ID` و نام تنها پارامتر قالب را بدون علامت `#` در `SMSIR_CODE_PARAMETER` قرار دهید. مثلاً برای `#CODE#` نام پارامتر `CODE` است. پس از تغییر متغیرهای محیطی، سرور را دوباره اجرا کنید. در استقرار مستقل یا Docker این مقادیر را در زمان اجرا به سرور بدهید.

- ادمین کل در «مدیریت سامانه ← تنظیمات پیامک» می‌تواند اتصال و قالب را بدون ارسال پیامک بررسی کند، قالب ورود را تغییر دهد یا ارسال کد ورود را متوقف کند. تغییرات ذخیره‌شده در `app_meta` از درخواست بعدی بر مقادیر اولیهٔ قالب ورود اولویت دارند. کلید فقط روی سرور نگهداری می‌شود.
- در صفحهٔ ورود، «با کد یکبارمصرف» را انتخاب کنید. درخواست کد برای حساب فعال، پیامک واقعی و هزینه‌دار ارسال می‌کند. ورود با رمز عبور مستقل از این درگاه است.
- `SMS_DRIVER` درگاه ثبت‌نام و بازیابی رمز را تعیین می‌کند و در صورت خالی بودن `SMS_LOGIN_DRIVER` برای ورود هم استفاده می‌شود. مقادیر مجاز آن `smsir`، `melipayamak` و `console` هستند. با `SMS_DRIVER=smsir`، ثبت‌نام و بازیابی رمز از قالب محیطی استفاده می‌کنند. برای توسعهٔ کاملاً شبیه‌سازی‌شده، `SMS_DRIVER=console` و `SMS_LOGIN_DRIVER=` را تنظیم کنید. شبیه‌ساز در محیط توسعه کد را در پاسخ برمی‌گرداند.

## دستورها

| دستور               | کار                                                                       |
| ------------------- | ------------------------------------------------------------------------- |
| `npm run lint`      | ESLint                                                                    |
| `npm run typecheck` | تولید کلاینت Prisma و انواع مسیر + `tsc --noEmit`                         |
| `npm test`          | تست‌های واحد و یکپارچه (Vitest؛ یکپارچه به `DATABASE_URL_TEST` نیاز دارد) |
| `npm run e2e`       | تست‌های Playwright (دیتابیس `<test>_e2e` را می‌سازد و seed می‌کند)        |
| `npm run check`     | همه‌ی موارد بالا                                                          |

اسکریپت‌های داده (dev):

| دستور                                                              | کار                                                                                 |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `npm run db:seed`                                                  | نقش‌ها، ادمین کل، واژگان، گروه‌های شغلی، مقیاس‌ها، معیارهای کیفیت کانون             |
| `npx tsx scripts/import-org.ts` / `import-people.ts`               | ورود ساختار سازمانی (JSON نسخه‌ی قبلی) و افراد (ردیف‌های اکسل به JSON)؛ `--dry-run` |
| `npx tsx scripts/import-entry-paths.ts`                            | ورود نحوه‌های ورود به مرکز و نگاشت شناسه‌های قبلی                                   |
| `npx tsx scripts/demo-positions.ts [--remove]`                     | عنوان و پست آزمایشی (`legacy_id` «demo:…»)                                          |
| `npx tsx --conditions=react-server scripts/scenario.ts [--remove]` | سناریوی کامل تستی (`docs/scenario.md`)                                              |
| `npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-competencies.ts [--dry-run]` | ورود ۶۲ شایستگی AM و چمران ۱ (D-1501) |
| `npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-competency-models.ts [--dry-run]` | ۱۹ مدل شایستگی پیش‌نویس AM و چمران ۱ (D-1502) |
| `npx tsx --require ./scripts/support/server-only-stub.cjs scripts/demo-2026-11.ts [--remove]` | سناریوی نمایشی پرزنت `DEMO-2026-11` (`docs/demo-2026-11.md`) |
| `npx tsx --require ./scripts/support/server-only-stub.cjs scripts/gap-course-test.ts [--remove]` | داده‌ی آزمایشی موتور پیشنهاد دوره از گپ (8c) |
| `npx tsx --require ./scripts/support/server-only-stub.cjs scripts/test-assessment-finance.ts [--remove]` | داده‌ی آزمایشی امور مالی کانون (7f) |
| `npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-data-entry.ts <file.xlsx> [--dry-run]` | ورود قالب پرشده‌ی `docs/data-entry/01..06` از راه سرویس‌ها؛ با هر خطا هیچ چیز نوشته نمی‌شود (D-2101) |
| `node scripts/data-entry/dump-lists.mjs <out.json>` سپس `python scripts/data-entry/build_templates.py <out.json> docs/data-entry` | بازسازی شش قالب اکسل با فهرست‌های مجاز از dev (فقط‌خواندنی؛ نیاز به openpyxl) |

مستندات:

- [docs/SPEC.md](docs/SPEC.md) — سند بازنویسی (منبع حقیقت)
- [docs/DOMAIN.md](docs/DOMAIN.md) — منطق نظام‌نامه و فاصله‌ها با سند
- [docs/design/assessment.md](docs/design/assessment.md) — شایستگی، کانون ارزیابی، کارنامه
- [docs/design/learning.md](docs/design/learning.md) — آموزش و توسعه، برنامه‌ریزی کلان
- [docs/design/organizing.md](docs/design/organizing.md) — ساماندهی و پایش: گواهینامه، هسته، جانشین‌پروری
- [docs/design/dashboard.md](docs/design/dashboard.md) — داشبورد اصلی و نمودارها
- [docs/scenario.md](docs/scenario.md) — سناریوی کامل تستی و نقاط تطبیق با نظام‌نامه
- [docs/demo-2026-11.md](docs/demo-2026-11.md) — سناریوی نمایشی پرزنت و مسیر صفحه‌ها
- [docs/presentation-script.md](docs/presentation-script.md) — متن ارائه‌ی سامانه
- [docs/review/integration-2026-11-25.md](docs/review/integration-2026-11-25.md) — بازنگری یکپارچگی ماژول‌ها
- [docs/data-entry/](docs/data-entry/) — قالب‌های اکسل ورود داده (۶ کارپوشه؛ ورود: `scripts/import-data-entry.ts`)
- [docs/PROGRESS.md](docs/PROGRESS.md) — پیشرفت فازها
- [docs/DECISIONS.md](docs/DECISIONS.md) — تصمیم‌های فنی و کسب‌وکاری
