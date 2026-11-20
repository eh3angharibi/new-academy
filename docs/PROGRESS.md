# پیشرفت پروژه

| فاز | عنوان                                     | وضعیت |
| --- | ----------------------------------------- | ----- |
| 0   | اسکلت و پایه‌ها                           | ✅    |
| 1   | احراز هویت، کاربران، نقش‌ها، ممیزی        | ✅    |
| 2   | فیلدساز پویا                              | ⏳    |
| 3   | دیکشنری‌ها                                | 🔄    |
| 4   | ساختار سازمانی + محدوده                   | ⏳    |
| 5   | منابع انسانی                              | 🔄    |
| 6   | شایستگی‌ها                                | ⏳    |
| 7   | کانون ارزیابی + پنل ارزیاب                | ⏳    |
| 8   | توسعه و یادگیری                           | ⏳    |
| 9   | مخزن استعداد                              | ⏳    |
| 10  | مسیر مدیر، شبکه‌ی قابلیت‌ها، اشتراک محتوا | ⏳    |
| 11  | پنل مشاهده‌گر + ممیزی گزارش‌ها            | ⏳    |
| 12  | مهاجرت داده از Mongo                      | ⏳    |
| 13  | E2E کامل، بازبینی امنیت، استقرار          | ⏳    |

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

- lint ✅ · typecheck ✅ · Vitest (۴۳ تست واحد + یکپارچه) ✅ · E2E (۵ تست دسکتاپ/موبایل) ✅

**نحوه‌ی اجرا**

```
cp .env.example .env        # و مقادیر را پر کنید
npm install
npx prisma migrate dev      # ساخت جدول‌ها
npm run db:seed
npm run dev                 # http://localhost:3012
npm run check               # lint + typecheck + test + e2e
```

## فاز ۱ — احراز هویت، کاربران، نقش‌ها، ممیزی (2026-11-20)

**ساخته شد**

- مدل‌ها: `Role`، `User` (با `tokenVersion` برای ابطال نشست)، `Otp` (کد هش‌شده)، `AdminChangeLog`، `ReportAuditLog`، `UploadArtifact`.
- ورود با موبایل + رمز، ورود با کد یکبارمصرف، ثبت‌نام با OTP (نقش پیش‌فرض viewer)، فراموشی رمز با OTP. حداکثر ۳ درخواست کد در دقیقه، انقضای ۵ دقیقه، حداکثر ۵ تلاش برای هر کد، محدودیت نرخ ورود.
- JWT در کوکی httpOnly `gv_auth_token` (۷ روز). `proxy.ts` فقط بررسی خوش‌بینانه؛ `requireAccess`/`requirePage` نقش و وضعیت را در هر درخواست از دیتابیس می‌خوانند. تغییر نقش/وضعیت/رمز همه‌ی نشست‌های قبلی را باطل می‌کند.
- کاتالوگ مجوزها `lib/permissions.ts` (تنها منبع حقیقت) + کلیدهای «فقط ادمین کل».
- سازنده‌ی CRUD عمومی `lib/crud.ts` (دسترسی + zod + لاگ ممیزی با diff + خطای فارسی ۴۰۹/۴۰۴).
- لایه‌ی فرم مشترک: `ResourceForm` + فیلدهای `TextField`/`SelectField`/`DateField`/... (خطای سرور روی فیلد، اسکرول به اولین خطا، دکمه‌ی loading).
- پوسته‌ی مشترک پنل‌ها (منوی کناری فیلترشده بر اساس مجوز، موبایل، خروج، تعویض پنل).
- صفحه‌ها: `/auth/login|register|forgot-password`، `/admin` (داشبورد)، `/admin/users` و `/admin/roles` (لیست/جدید/نمایش/ویرایش، ماتریس مجوز)، `/admin/audit-log` (فقط ادمین کل)، داشبورد خالی `/assessor` و `/viewer`.
- Seed: پنج نقش سیستمی، ادمین کل از `SEED_ADMIN_MOBILE`/`SEED_ADMIN_PASSWORD`، و در محیط غیرتولیدی یک کاربر نمونه برای هر نقش (`scripts/seed-data/demo-users.ts`).

**بررسی‌ها:** lint ✅ · typecheck ✅ · Vitest ۶۳ تست ✅ · E2E ۱۸ تست ✅

## فاز ۳ — دیکشنری‌ها (در جریان)

### واژگان فرد و استخدام ✅ (2026-11-20)

- جدول واحد `person_vocabulary_items` برای ده نوع (جنسیت، تأهل، نوع قرارداد، مقطع تحصیلی، رشته، دانشگاه، نوع دانشگاه، روش جذب، استان، شهرستان زیرمجموعه‌ی استان — D-307)؛ رجیستری انواع در `modules/person-vocabulary/kinds.ts`.
- صفحه‌ها: `/admin/person-vocabulary` (کارت هر نوع با تعداد مقادیر)، `/admin/person-vocabulary/[kind]` (فهرست)، `…/new`، `…/[id]`، `…/[id]/edit`. API: `/api/admin/person-vocabulary?kind=` و `/[id]`.
- تکراری‌گیری با یکسان‌سازی حروف عربی/ارقام/فاصله، غیرفعال‌سازی به‌جای حذف، لاگ ممیزی، seed پایه (D-301..D-307).
- آماده برای ماژول‌های بعدی: `vocabularyOptions`، `assertVocabularyItem`.

**بررسی‌ها:** lint ✅ · typecheck ✅ · Vitest ۷۸ تست ✅ · E2E واژگان ۲ تست ✅ (تست «header: dark mode…» مربوط به تغییرات هدر هنوز commit‌نشده شکست می‌خورد)

**باقی‌مانده‌ی فاز ۳:** دسته‌ها، واژگان شاخص، دوره‌های شمسی، مسیر ورود.

## فاز ۵ — منابع انسانی (در جریان)

### پروفایل افراد ✅ (2026-11-20)

- جدول `person_profiles` با ارجاع به واژگان فرد و استخدام (شامل استان → شهرستان)، عکس و رزومه، وضعیت اشتغال و وضعیت رکورد (D-501، D-505).
- صفحه‌ها: `/admin/hr/people` (جدول با ردیف، نام، کد ملی، وضعیت اشتغال، سمت فعلی، نحوه ورود، وضعیت رکورد، عملیات + جست‌وجو و CSV)، `/new`، `/[id]` (نمایش با عکس و دانلود رزومه)، `/[id]/edit`. API: `/api/admin/hr/people` و `/[id]` با `crudRoutes` و مجوز `admin.hr_core`.
- آپلود امن عکس/رزومه با کشیدن‌ورهاکردن یا انتخاب (`components/ui/file-drop.tsx`، `FileField`)، بررسی نوع واقعی فایل و سقف حجم در مرورگر و سرور، سرو فایل با دسترسی پروفایل (D-504).
- `DataTable.rowNumbers`، `lib/file-types.ts`، `lib/uploads.ts` برای ماژول‌های بعدی.

**بررسی‌ها:** lint ✅ · typecheck ✅ · Vitest ۹۱ تست ✅ · E2E ۲۲ از ۲۳ ✅ (تست «header: dark mode…» همان شکست قبلی مربوط به تغییرات هدرِ commit‌نشده است)

**باقی‌مانده‌ی فاز ۵:** پست‌ها و انتصاب با تاریخچه (پر شدن «سمت فعلی» و «نحوه ورود»)، تگ‌های درختی افراد، اعمال محدوده‌ی هلدینگ/شرکت (D-502).
