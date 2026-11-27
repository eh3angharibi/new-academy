# پرامپت بازنویسی سامانه «مرکز رشد و توسعه» (Rava Academy)

> این متن را کامل به عامل هوش مصنوعی برنامه‌نویس (مثل Claude Code) بدهید.
> عامل باید کل پروژه را از صفر، بدون دخالت برنامه‌نویس، فاز به فاز بسازد، تست کند و تحویل دهد.

---

## ۰. نقش تو و قواعد کار

تو مهندس ارشد و تنها برنامه‌نویس این پروژه هستی. هیچ برنامه‌نویس انسانی کد را بازبینی یا اصلاح نمی‌کند؛ پس:

1. **خودت تصمیم بگیر و جلو برو.** فقط وقتی سؤال بپرس که یک قاعده‌ی کسب‌وکار در این سند واقعاً مبهم باشد؛ در غیر این صورت منطقی‌ترین گزینه را انتخاب کن و در `docs/DECISIONS.md` ثبت کن.
2. **فاز به فاز کار کن** (بخش ۹). هر فاز فقط وقتی تمام است که «تعریف انجام» (بخش ۱۰) برایش برقرار باشد.
3. **بعد از هر فاز:** `lint`، `typecheck`، تست واحد و تست E2E را اجرا کن و همه باید سبز باشند؛ سپس commit کن و `docs/PROGRESS.md` را به‌روز کن.
4. **کد تکراری ممنوع.** هر الگوی تکراری (آیکون، کلاس استایل فیلد، فرمت تاریخ، بررسی دسترسی، پیام خطای تکراری، CRUD عمومی) فقط یک‌بار در ماژول پایه نوشته می‌شود. نسخه‌ی قبلی این پروژه دقیقاً از همین مشکل رنج می‌برد.
5. **هیچ فایلی بیش از ~۳۰۰ خط نشود**؛ فرم‌ها و جدول‌های بزرگ را به زیرکامپوننت بشکن.
6. **هیچ CDN‌ای مجاز نیست**؛ فونت، آیکون و کتابخانه‌ها محلی باشند.
7. اطلاعات محرمانه (رمز پیامک، JWT secret) فقط در `.env` باشد و هرگز commit نشود؛ `.env.example` بساز.

---

## ۱. سامانه چیست (منطق کسب‌وکار)

سامانه‌ی **مدیریت استعداد و توسعه‌ی منابع انسانی** برای یک گروه هلدینگی است. زنجیره‌ی اصلی:

```
ساختار سازمانی  →  افراد و انتصاب به پست  →  تعریف شایستگی و سطح مورد انتظار هر پست
      →  کانون ارزیابی (سنجش افراد با ابزارها و ارزیاب‌ها)  →  محاسبه‌ی شکاف شایستگی
      →  پیشنهاد و اجرای دوره‌های توسعه  →  مخزن استعداد (رتبه‌بندی برای شغل هدف + گواهی عضویت)
      →  مسیر مدیر شدن (برنامه‌ی اقدام مدیریتی)  →  گزارش‌های مدیریتی برای مشاهده‌گران
```

ماژول‌ها:

| ماژول | کار |
|---|---|
| احراز هویت | ورود با موبایل/کد ملی + رمز، یا با کد یکبارمصرف پیامکی (OTP)؛ ثبت‌نام با OTP؛ فراموشی رمز با OTP |
| کاربران و نقش‌ها | CRUD کاربر، نقش، ماتریس مجوز هر نقش، محدوده‌ی هلدینگ/شرکت هر کاربر |
| ساختار سازمانی | هلدینگ → شرکت → بخش (Segment) → دپارتمان؛ سمت (JobTitle)؛ سطح مدیریتی؛ دسته؛ **پست سازمانی (WorkPost)** = شرکت + سمت + سطح مدیریتی |
| دیکشنری‌ها | واژگان فردی (جنسیت، تأهل، نوع قرارداد، تحصیلات، رشته، دانشگاه، نوع دانشگاه، روش جذب، سال هدف، دانشگاه هدف)؛ واژگان شاخص (پرچم ۱..۵، امتیاز ۱..۴، امتیاز کل، پاداش)؛ دوره‌های زمانی شمسی؛ مسیر ورود به شغل (EntryPath) |
| منابع انسانی | پروفایل فرد (PersonProfile)، انتصاب فرد به پست با تاریخچه (PersonJobAssignment)، تگ‌های درختی افراد |
| شایستگی‌ها | تعریف شایستگی (عمومی/تخصصی/روانشناختی) با سطوح؛ سطح مورد انتظار هر پست؛ امتیاز شایستگی هر فرد |
| کانون ارزیابی | ابزارها (روان‌سنجی، شخصیت، شایستگی عمومی/تخصصی/روانشناختی با معیار درصدی)، کمیته‌ی ارزیابی، برنامه‌ی ارزیابی، شرکت‌کنندگان، ثبت نتایج ارزیاب‌ها، نمره‌ی نهایی، ارزیابی کیفیت خود کانون |
| توسعه و یادگیری | کاتالوگ دوره با شایستگی‌های هدف؛ اجرای دوره با جلسات، ثبت‌نام، حضور و غیاب، ارزشیابی لیکرت و لایسنس SpotPlayer؛ مسیرهای یادگیری مرحله‌ای؛ برنامه‌ی سالانه با هدف‌های کلان و هلدینگی؛ نمای کلان برنامه در برابر اجرا؛ پیشنهاد آموزش بر اساس گپ و برنامه‌ی توسعه‌ی فردی (طراحی: `docs/design/learning.md`) |
| مخزن استعداد | پرونده‌ی هر فرد در مخزن (فیلدهای پویا)، نمودارهای شایستگی، رتبه‌بندی برای شغل هدف، خروجی چاپ/CSV، گواهی عضویت با QR قابل‌استعلام عمومی |
| مسیر مدیر شدن | داشبورد KPI، فیلتر چندبعدی، برنامه‌ی اقدام مدیریتی برای افراد منتخب |
| شبکه‌ی قابلیت‌ها | ثبت «مسئله» با تگ و استان و پیشنهاد خودکار افراد مناسب بر اساس تگ‌ها |
| اشتراک محتوا | انتشار فایل/لینک برای همه یا کاربران مشخص |
| فیلدساز پویا | ادمین برای هر ماژول فیلد تعریف می‌کند (نوع، اجباری، ترتیب، نقش‌های مجاز دیدن/ویرایش، محدود به پست/سمت/مسیر ورود)، با نسخه‌بندی |
| ممیزی | لاگ همه‌ی تغییرات ادمین؛ لاگ مشاهده/خروجی گزارش‌های حساس |

---

## ۲. نقش‌ها، مجوزها و محدوده‌ی داده

### نقش‌ها
| slug | نام | پنل |
|---|---|---|
| `super_admin` | ادمین کل | `/admin` — همیشه همه‌ی مجوزها، مستقل از دیتابیس |
| `holding_admin` | ادمین هلدینگ | `/admin` — فقط داده‌ی هلدینگ‌های مجاز خودش |
| `company_admin` | ادمین شرکت | `/admin` — فقط داده‌ی شرکت‌های مجاز خودش |
| `assessor` | ارزیاب | `/assessor` |
| `viewer` | مشاهده‌گر | `/viewer` — پنل شخصی فرد؛ فقط خواندنی جز پیام به رئیس مرکز و نظر درباره‌ی سامانه (D-1700) |

### کاتالوگ مجوزها (تنها منبع حقیقت؛ اضافه‌کردن بخش جدید = افزودن یک کلید)
`admin.dashboard`, `admin.users`*, `admin.roles`*, `admin.field_builder`*, `admin.categories`*, `admin.holdings`*, `admin.companies`*, `admin.org_structure`*, `admin.job_positions`*, `admin.person_vocabulary`*, `admin.indicators`*, `admin.excel_model`, `admin.hr_core`, `admin.capability_network`, `admin.content`, `admin.competencies`, `admin.assessment_center`, `admin.learning_development`, `admin.talent_pool`, `admin.manager_journey`, `admin.holding_panel`, `assessor.panel`, `viewer.panel`

کلیدهای ستاره‌دار فقط برای `super_admin` قابل اعطا هستند.

### قواعد دسترسی (سخت‌گیرانه)
- هر درخواست API نقش و وضعیت فعال‌بودن کاربر را **از دیتابیس** می‌خواند (نه فقط از JWT)، چون نقش ممکن است عوض شده باشد.
- `holding_admin` و `company_admin` در **همه‌ی** لیست‌ها، جزئیات، ویرایش، حذف و گزارش‌ها فقط داده‌ی محدوده‌ی خود را می‌بینند. محدوده‌ی افراد = افرادی که انتصاب فعالشان در پست‌های آن هلدینگ/شرکت است. ادمین هلدینگ نمی‌تواند هلدینگ جدید بسازد.
- ارزیاب فقط برنامه‌هایی را می‌بیند که عضو کمیته‌ی آن‌هاست؛ داده‌ی حساس افراد را حداقلی می‌بیند؛ فقط در «پنجره‌ی مجاز» نتیجه ثبت/ویرایش می‌کند: `plan.status == "scheduled"` و اکنون بین `plannedFrom` و `plannedTo`. بعد از آن رکورد قفل است.
- مشاهده‌گر هیچ عملیات نوشتنی ندارد (هم در UI و هم در API — تست امنیتی لازم است). مشاهده و خروجی گزارش‌های حساس در `ReportAuditLog` ثبت می‌شود.
- فیلدهای پویا بر اساس `visibleForRoles` / `editableForRoles` نمایش/ویرایش می‌شوند.
- این قواعد را در **یک لایه‌ی مرکزی** پیاده کن (مثلاً `requireAccess({ permission, scope })` + helper‌های `scopeWhere(user)`)، نه کپی در هر route.

---

## ۳. تکنولوژی

### سیستم فعلی (برای اطلاع)
Next.js 16 (App Router) + React 19 + JavaScript، Tailwind 4، MongoDB با Mongoose 9، zod 4، JWT در کوکی `gv_auth_token` (۷ روز)، bcryptjs، TanStack Table، react-select، react-multi-date-picker، SweetAlert2، Chart.js، sharp، SOAP برای پیامک ملی‌پیامک، Vitest، خروجی `standalone` با `node server.js` روی پورت 3012.

### پشته‌ی بازنویسی (تصمیم قطعی)
| لایه | انتخاب | دلیل |
|---|---|---|
| زبان | **TypeScript (strict)** | خطای هوش مصنوعی را کامپایلر می‌گیرد، نه کاربر |
| فریم‌ورک | Next.js (App Router، آخرین نسخه‌ی پایدار) + React | ادامه‌ی همان معماری Server/Client Component |
| دیتابیس | **PostgreSQL 16** | توضیح در بخش ۴ |
| ORM | **Prisma** (schema + migrations) | اسکیمای خوانا و مهاجرت خودکار |
| اعتبارسنجی | zod — یک schema برای فرم و API (مشترک) | |
| احراز هویت | JWT در کوکی httpOnly + bcrypt؛ middleware برای مسیرها | مثل سیستم فعلی |
| UI | Tailwind + shadcn/ui (کپی محلی) + lucide-react | آیکون و کامپوننت پایه‌ی یکدست |
| جدول | TanStack Table در یک کامپوننت `DataTable` عمومی (مرتب‌سازی، فیلتر، صفحه‌بندی، خروجی CSV) | |
| تاریخ | تقویم شمسی؛ نمایش با `Intl` `fa-IR-u-ca-persian`؛ انتخابگر تاریخ شمسی محلی؛ ذخیره همیشه UTC | |
| نمودار | Chart.js یا Recharts | |
| فونت | Vazirmatn محلی؛ کل UI راست‌چین (`dir="rtl"`) | |
| پیام‌ها | SweetAlert2 یا Toast یکدست؛ همه‌ی متن‌ها فارسی | |
| پیامک | ملی‌پیامک SOAP `SendByBaseNumber2` با Pattern؛ پشت یک interface تا در تست/توسعه mock شود | |
| فایل | ذخیره‌ی محلی (`UPLOAD_DIR`) پشت interface با امکان S3 بعداً؛ نام فایل UUID | |
| تست | Vitest (واحد/یکپارچه با Postgres تستی) + Playwright (E2E همه‌ی نقش‌ها) | |
| کیفیت | ESLint + Prettier + `tsc --noEmit` در CI | |
| اجرا | Docker Compose (app + postgres) برای توسعه؛ خروجی standalone برای production | |

---

## ۴. دیتابیس — تعیین تکلیف

**تصمیم: مهاجرت از MongoDB به PostgreSQL.**

دلیل: داده ذاتاً رابطه‌ای است (هلدینگ ← شرکت ← پست ← انتصاب ← فرد ← ارزیابی ← نتیجه)، کلیدهای یکتای ترکیبی زیاد دارد، جلوگیری از حذف رکورد وابسته لازم است و گزارش‌ها join سنگین دارند. در نسخه‌ی Mongo همه‌ی این‌ها با کد دستی پیاده شده بود. در Postgres با Foreign Key و `ON DELETE RESTRICT` خودکار می‌شود. داده‌های واقعاً پویا (مقادیر فیلدهای پویا، snapshot نسخه‌ها، metadata لاگ) در ستون **JSONB** نگه‌داری می‌شوند.

قواعد عمومی جدول‌ها:
- کلید اصلی `id uuid`؛ ستون `legacy_id text unique` برای نگه‌داشتن ObjectId قدیمی (برای مهاجرت داده).
- همه‌ی جدول‌های تعریفی: `sort_order int default 0`، `is_active bool default true`، `created_at`، `updated_at`.
- «حذف» رکوردی که جای دیگری استفاده شده ممنوع است (FK با RESTRICT + پیام فارسی «این مورد در X استفاده شده است»). غیرفعال‌سازی جای حذف را می‌گیرد.
- آرایه‌های ارجاعی Mongo (مثل `assessors[]`، `tags[]`) به **جدول واسط** تبدیل می‌شوند.
- زیرسندهای Mongo (مثل `levels[]` شایستگی) جدول فرزند می‌شوند.

### مهاجرت داده‌ی موجود
داده‌ی فعلی در `database/rava-academy.archive.gz` (mongodump، MongoDB 7، دیتابیس `rava_academy_gv`، ۵۵ کالکشن، ~۲۶۰۰ سند) و فایل‌های آپلود در `shared/uploads/<uuid>` است. یک اسکریپت `scripts/migrate-from-mongo.ts` بنویس که:
1. از Mongo محلی بخواند و به ترتیب وابستگی در Postgres درج کند، ObjectId را در `legacy_id` نگه دارد و ارجاع‌ها را با نگاشت legacy→uuid وصل کند.
2. رمزهای bcrypt کاربران را بدون تغییر منتقل کند (کاربران با همان رمز وارد شوند).
3. فایل‌های آپلود را با همان UUID کپی کند.
4. در پایان گزارش تطبیق بدهد: تعداد رکورد هر کالکشن در مبدأ و مقصد باید برابر باشد؛ تستی بنویس که این را بررسی کند.

---

## ۵. مدل داده (موجودیت‌ها، ویژگی‌ها، ارتباطات)

> نماد: `→ X` یعنی FK به X؛ `[]→ X` یعنی چند-به-چند (جدول واسط)؛ `UQ(...)` یعنی یکتا.

### ۵.۱ کاربر و دسترسی
- **User**: firstName, lastName, mobile (UQ، فرمت `09XXXXXXXXX`، نرمال‌سازی ارقام فارسی), nationalId (UQ، ۱۰ رقم، اختیاری), email, passwordHash, role (→ Role.slug), isActive, `[]→ Holding` (allowedHoldings), `[]→ Company` (allowedCompanies).
- **Role**: slug (UQ، `^[a-z][a-z0-9_]*$`), name, description, isSystem, isSuper, isActive, sortOrder, permissionKeys text[].
- **Otp**: phone, code, kind (1=ثبت‌نام، 2=فراموشی رمز، 3=ورود), expiresAt (۵ دقیقه؛ رکوردهای منقضی پاک شوند). حداکثر ۳ درخواست کد در دقیقه برای هر شماره و نوع.
- **AdminChangeLog**: actor → User, action (create|update|delete), resource, resourceId, summary, metadata JSONB, createdAt.
- **ReportAuditLog**: actor → User, actorRole, reportKey, action (view|export), route, metadata JSONB.
- **UploadArtifact**: fileId (UUID، UQ), originalName, mimeType, size, uploadedBy → User.

### ۵.۲ ساختار سازمانی
- **Holding**: name (UQ), shortName (UQ), industry, domain, kind.
- **Company**: → Holding, name, shortName, province. UQ(holding, name)، UQ(holding, shortName).
- **Segment** (بخش): → Holding, → Company, name. UQ(company, name).
- **OrgDepartment** (دپارتمان): → Holding, → Company, → Segment (اختیاری), name. UQ(company, segment, name).
- **JobTitle** (سمت): → Holding, → Company, → Segment?, → OrgDepartment?, name. UQ(company, name).
- **ManagementLevel**: → Holding, → Company, → Segment?, → OrgDepartment?, name. UQ(company, name). (ترتیب سطح = sortOrder، در رتبه‌بندی استفاده می‌شود.)
- **Category**: name (UQ).
- **WorkPost** (پست سازمانی قابل انتساب): → Holding, → Company, → Category?, → JobTitle, → ManagementLevel?, displayLabel. UQ(company, jobTitle, managementLevel).
- **AssignmentEntryPath** (مسیر ورود): name (UQ).
- **JalaliPeriod**: name, startYear, startMonth, endYear, endMonth (۱..۱۲). UQ(همه‌ی چهار مقدار).

### ۵.۳ دیکشنری‌ها (هر کدام: name UQ, sortOrder, isActive)
- واژگان فردی: Gender, MaritalStatus, ContractType, EducationLevel, FieldOfStudy, University, UniversityType, RecruitmentMethod, TargetYear, TargetUniversity. (پیشنهاد: یک جدول `person_vocabulary(kind, name)` با UQ(kind, name) به‌جای ۱۰ جدول.)
- **IndicatorVocabularyItem**: kind ∈ {flag-1..5, score-1..4, total-score, bonus}, name. UQ(kind, name).

### ۵.۴ منابع انسانی
- **PersonProfile**: firstName*, lastName*, mobile, nationalId (UQ), age, → Gender, → MaritalStatus, → ContractType, → EducationLevel, → FieldOfStudy, → University, → UniversityType, → RecruitmentMethod, → TargetYear, → TargetUniversity (همه اختیاری), province, tenureNote, employmentStatus (employed|unemployed|on_leave|retired|other), linkedUser → User (UQ، اختیاری: حساب ورود همان فرد), profilePhoto (فایل), resumeFile (فایل), `[]→ PersonTag`, assessmentFinalScore (۰..۱۰۰، محاسبه‌شده), learningTotalHours, learningAverageScore (محاسبه‌شده).
- **PersonJobAssignment**: → PersonProfile, → WorkPost, → AssignmentEntryPath, effectiveFrom*, effectiveTo (null = انتصاب جاری), notes. تاریخچه حفظ می‌شود.
- **PersonTag**: name (UQ), group (assessment_eval|learning_dev|org_monitoring), color, description, فرزندان (`[]→ PersonTag` — درخت).

### ۵.۵ شایستگی

> **جایگزین‌شده:** مدل پیاده‌شده در `docs/design/assessment.md` و D-801..D-805 است (مقیاس سطح‌بندی مشترک، دسته‌ی ثابت، مدل شایستگی نسخه‌دار روی گروه شغلی × سطح). فهرست زیر سند اولیه است.

- **Competency**: name (UQ), code (UQ اختیاری), description, competencyKind (general|specialized|psychological), `[]→ WorkPost` (applicableWorkPosts), `[]→ AssignmentEntryPath`.
- **CompetencyLevel** (جدول فرزند): → Competency, name, order, minNumeric, maxNumeric.
- **CompetencyWorkPostExpectation**: → WorkPost, → Competency, → CompetencyLevel (expected). UQ(workPost, competency).
- **CompetencyPersonScore**: → PersonProfile, → Competency, useLevel, → CompetencyLevel?, useNumeric, numericValue, note. UQ(person, competency). سطح انتخابی باید متعلق به همان شایستگی باشد.

### ۵.۶ کانون ارزیابی

> **جایگزین‌شده:** مدل پیاده‌شده در `docs/design/assessment.md` و D-806..D-815 است (بانک ارزیاب و ابزار، اجرای کانون با تیم و تمرین، نمره‌ی خام، جلسه‌ی یکپارچه‌سازی و نیم‌رخ، کیفیت کانون، کارنامه). فهرست زیر سند اولیه است.

- **PsychometricTool**, **PersonalityTool**: name (UQ).
- **CompetencyTool** (سه نوع general|specialized|psychological؛ یک جدول با ستون kind): name (UQ), → JobTitle, → AssignmentEntryPath, `[]→ PsychometricTool`, `[]→ PersonalityTool`, معیارها: جدول فرزند (→ Competency, → CompetencyLevel, numericPercent ۰..۱۰۰). شایستگی هر معیار باید برای پست‌های آن سمت تعریف شده باشد.
- **AssessmentCommittee**: → WorkPost? (UQ اگر پر باشد), manager → User?, committeeNumber (UQ اختیاری), `[]→ User` (assessors، حداقل یک نفر با نقش ارزیاب), title, committeeType, executor, ابزارها (جدول فرزند: nameEn, nameFa, weight ۰..۱۰۰), notes.
- **AssessmentPlan** (انتصاب فرد به کانون): title*, planCode, executor, entryChannel (appointments|other), → PersonProfile (participant), → WorkPost (پست هدف), → AssessmentCommittee, `[]→ PsychometricTool`, `[]→ PersonalityTool`, plannedFrom, plannedTo, status (draft|scheduled|cancelled|done), cancelReason (اجباری در لغو).
- **AssessmentParticipant**: → AssessmentPlan, → PersonProfile, status (pending|present|absent|done), note, → AssignmentEntryPath, assessmentCenterScore, psychologyCenterScore (۰..۱۰۰), growthCenterExpertOpinion, centerExpertOpinion. UQ(plan, person).
- **AssessmentResult**: → AssessmentPlan, → PersonProfile, assessor → User?, toolKind (psychometric|personality|general_competency|specialized_competency|psychological_competency), toolName, numericScore (۰..۱۰۰), note. UQ(plan, person, assessor, toolKind, toolName).
- **AssessmentCenterEvaluation** (ارزیابی کیفیت کانون): → AssessmentCommittee, committeeTitle, committeeNumber, executor, auditor → PersonProfile, شش نمره‌ی ۰..۱۰ (competencyClarity, observationOpportunity, exerciseTimeAdequacy, technicalEnvironmentalIssues, scoringFormClarity, otherQuestions), totalScore (جمع، حداکثر ۶۰), status (satisfactory اگر total ≥ ۳۶، وگرنه needs_improvement).

### ۵.۷ توسعه و یادگیری (پیاده‌شده؛ جزئیات: `docs/design/learning.md`، D-901..D-912)
- **LearningCourse** (`learning_courses`): title (UQ), code (UQ اختیاری), learningType (formal|experiential|interactive|feedback), delivery (in_person|online|offline|blended), durationHours (اعشاری), provider, instructor, description, syllabus, passThreshold (پیش‌فرض ۶۰), minGap «حداقل گپ برای پیشنهاد» (۰..۱۰۰، پیش‌فرض ۲۰)، مخاطب: `[]→ JobFamily` × levels[] (خالی = همه), syllabusFile → UploadArtifact, spotPlayerCourseId, links (title, url), isActive.
  - **LearningCourseCompetency**: → Competency, targetScore (۰..۱۰۰، «تا سطح»)، weight ۱..۱۰ — جای آستانه‌های سه‌گانه‌ی شکاف (D-902).
  - **LearningCourseCriterion**: label, weight ۱..۱۰۰, source (manual|attendance، حداکثر یکی attendance)؛ پیش‌فرض: مشارکت در یادگیری (از حضور)، تکالیف و پروژه‌ها، ارزیابی منتور، ارزیابی مدیر آموزش و توسعه.
- **LearningRun** (`learning_runs`): → LearningCourse (ثابت), title (UQ در دوره), code (UQ), → AssignmentEntryPath? (فقط نوع توسعه و یادگیری), delivery, startDate, endDate, instructor, location, onlineUrl, capacity, status (planned|enrolling|running|finished|cancelled + cancelReason), criteria (snapshot JSONB معیارهای دوره با کلید c1..cn), → LearningPlanItem?, cost, finishedAt/finishedBy (پایان‌یافته = فقط‌خواندنی؛ بازگشایی با لاگ).
- **LearningSession**: → LearningRun, sessionDate, startTime, hours, topic.
- **LearningEnrollment**: → LearningRun, → PersonProfile (اجباری)، source (direct|manager|gap)، status (registered|in_progress|passed|failed|withdrawn|absent؛ قبول/مردود فقط با «ثبت نتایج»)، scores JSONB (کلید معیار → لیکرت ۱..۵)، attendancePercent, achievedPercent, earnedHours, spotPlayerLicense, spotPlayerUrl, note. UQ(run, person).
- **LearningAttendance**: → LearningEnrollment × → LearningSession, status (present|late|absent|excused).
- **LearningPath** + **LearningPathStep**: name (UQ), → JobFamily?, levels[], گام‌ها = دوره + stage + isRequired (D-908).
- **LearningPlan** (یکتا بر سال شمسی) + **LearningPlanTarget** (هدف اختصاصی هلدینگ) + **LearningPlanItem** (دوره × فصل، plannedRuns, plannedParticipants, plannedBudget, priority, origin) (D-909..D-911).
- رویدادهای کارنامه: learning_enrolled، learning_completed (D-907).

### ۵.۸ مخزن استعداد، مسیر مدیر، قابلیت، محتوا
- **TalentPoolPathDetail**: دقیقاً یکی از (→ User یا → PersonProfile) — UQ روی هرکدام؛ values JSONB (کلید = nameKey فیلد پویا).
- **ManagerActionPlan**: → PersonProfile, → WorkPost? (هدف), title, description, dueDate, status (pending|in_progress|completed|cancelled), progressPercent, createdBy → User.
- **CapabilityIssue**: title, description, province, `[]→ PersonTag`, status (open|in_progress|resolved), createdBy → User.
- **SharedContent**: title, contentType, file, coverImage, link, visibility (public|private), `[]→ User` (گیرندگان در حالت private), createdBy.

### ۵.۹ فیلدهای پویا
- **DynamicFieldDefinition**: moduleKey (generic|hr_profile|organization|employment|assessment|talent_pool|…), nameKey (`^[a-z][a-z0-9_]*$`، UQ در ماژول), label, fieldType (text|number|date_persian|select|multiselect|boolean|file), isRequired, formSortOrder, tableSortOrder, options [{value,label}] یا منبع گزینه از یک واژگان فردی (personVocabularyKind), isActive, visibleForRoles[], editableForRoles[], محدودیت به `[]→ WorkPost`, `[]→ JobTitle`, `[]→ AssignmentEntryPath`, version.
- **DynamicFieldDefinitionVersion**: → DynamicFieldDefinition, version, action, snapshot JSONB, actor → User. UQ(field, version).
- غیرفعال‌کردن فیلد داده‌ی تاریخی را پاک نمی‌کند. فیلدهای پویا در فرم، جدول، فیلتر و خروجی گزارش دیده می‌شوند.

---

## ۶. قواعد محاسباتی (دقیقاً همین‌ها پیاده و تست شوند)

1. **نمره‌ی نهایی ارزیابی فرد** = میانگین `numericScore` نتایج فعال او، گرد به ۲ رقم؛ بعد از هر ثبت/ویرایش/حذف نتیجه در `PersonProfile.assessmentFinalScore` ذخیره شود.
2. **مقایسه‌ی سطح شایستگی**: order سطح کسب‌شده ≥ order سطح مورد انتظار → «ok»، کمتر → «gap»، نامشخص → «unknown». برای مقدار عددی: داخل بازه‌ی min/max سطح → in، کمتر low، بیشتر high.
3. **شکاف شایستگی ابزار** = درصد معیار − نمره‌ی فرد (هر دو محدود به ۰..۱۰۰؛ مثبت = کسری).
4. **پیشنهاد دوره** (گام 8c، D-902، D-913..D-915): برای هر شایستگی نمره‌دار با گپ **بیشتر از «حداقل گپ برای پیشنهاد»ِ همان دوره** (فیلد دوره، پیش‌فرض ۲۰، D-918) در آخرین نیم‌رخ نهایی‌شده (گپ = مورد انتظار − توافقی)، دوره‌های فعالی که آن شایستگی را هدف گرفته‌اند و مخاطبشان گروه و سطح فرد را می‌پوشاند؛ پله‌به‌پله (نزدیک‌ترین «تا سطح» بالاتر از سطح فعلی)، بدون دوره‌های قبول‌شده یا در جریان، رتبه = گپ × وزن، با متن «پیشنهاد شده به‌خاطر …». شایستگی‌های دروازه و توصیفی پیشنهاد آموزشی نمی‌گیرند.
5. **نمره‌ی دوره‌ی شرکت‌کننده** (D-905): هر نمره‌ی لیکرت ۱..۵ → درصد `(n/5)*100`؛ معیار «حضور» = درصد حضور = (حاضر + تأخیر) ÷ (حاضر + تأخیر + غایب)، غیبت موجه و خالی شمرده نمی‌شوند؛ میانگین وزنی = achievedPercent؛ قبولی اگر ≥ حد نصاب دوره. ساعت کسب‌شده = جمع ساعت جلسات حاضر/تأخیر، یا بدون جلسه، ساعت دوره برای قبول‌شده. «ثبت نتایج» فقط با نمره‌ی کامل همه‌ی شرکت‌کنندگان فعال.
6. **همگام‌سازی یادگیری با پروفایل**: learningTotalHours = جمع ساعت‌ها، learningAverageScore = میانگین نمره‌ها (محاسبه‌ای از ثبت‌نام‌ها، نه ستون تکراری).
   - **برنامه‌ریزی کلان** (D-908, D-912): پیشرفت مسیر = دوره‌های الزامی قبول‌شده ÷ کل الزامی؛ پیش‌نیاز = الزامی‌های مراحل قبل (هشدار، نه مسدود). جامعه‌ی هدف = پرونده‌های فعال شاغل یا مرخصی؛ نفر-ساعت هدف = سرانه × جامعه؛ مشارکت = افراد با ثبت‌نام فعال در اجراهای سال ÷ جامعه؛ وضعیت رنگی به نسبت زمان گذشته از سال (≥۹۰٪ انتظار سبز، ≥۶۰٪ زرد، وگرنه قرمز).
7. **رتبه‌بندی مخزن استعداد برای پست هدف** (همه‌ی نمره‌ها ۰..۱۰۰):
   - تناسب شغل فعلی/هدف: پست یکسان = ۱۰۰؛ نبود سطح = ۴۰؛ وگرنه `100 − |اختلاف ترتیب سطح مدیریتی| × 22`.
   - آمادگی ارزیابی: نمره‌ی نهایی، وگرنه میانگین ارزیابی، وگرنه ۰.
   - توسعه: `0.7 × میانگین نمره‌ی یادگیری + 0.3 × min(100, ساعت/120×100)`.
   - مسیر شغلی: `0.45 × پیشرفت در تاریخچه‌ی سطوح انتصاب + 0.55 × آمادگی`.
   - **کل** = `0.3×تناسب شغل + 0.3×ارزیابی + 0.2×مسیر شغلی + 0.2×توسعه`؛ مرتب‌سازی نزولی.
   - **دلیل رتبه** به فارسی نمایش داده شود (مثلاً اگر تناسب ≥۹۰، ارزیابی ≥۸۰، مسیر ≥۷۵، توسعه ≥۷۵ جمله‌ی مثبت مربوط اضافه شود).
8. **پیشنهاد شبکه‌ی قابلیت‌ها**: وزن تگ مستقیم ۳، تگ مرتبط (والد/فرزند) ۱.۵، تشابه نام تگ ۱ (نرمال‌سازی فارسی/عربی؛ شمول یا واژه‌ی مشترک ≥۳ حرف)، استان یکسان ۲.
9. **کیفیت کانون**: جمع شش نمره (≤۶۰)، رضایت‌بخش اگر ≥۳۶.
10. **گواهی عضویت مخزن استعداد**: صفحه‌ی چاپی A4 افقی با لوگو، نام، عنوان، تاریخ، شماره و QR؛ QR به یک صفحه‌ی **عمومی** استعلام می‌رود که با توکن HMAC امضاشده‌ی شناسه‌ی پرونده اعتبارسنجی می‌شود.
11. **نرمال‌سازی ورودی**: همه‌ی ارقام فارسی/عربی به انگلیسی؛ موبایل به `09XXXXXXXXX`؛ ممیز «٫» و «,» به «.».

---

## ۷. صفحه‌ها (مسیرها)

الگوی CRUD هر منبع: `/<panel>/<resource>` (لیست با DataTable) · `/new` · `/[id]` (نمایش) · `/[id]/edit`. پیش از ساخت هر صفحه، مجوز در سرور بررسی شود.

**عمومی:** `/` (انتخاب پنل) · `/auth/login` · `/auth/register` · `/auth/forgot-password` · صفحه‌ی عمومی استعلام گواهی · صفحه‌های خطا (400، 401، 403، 404، 429، 500، 502، 503، 504) با طراحی یکدست.

**پنل ادمین `/admin`** (منوی کناری به همین ترتیب):
داشبورد · مدیریت کاربران `users` · نقش‌ها و دسترسی `roles` · فیلدهای پویا `field-builder` · دسته‌ها `categories` · هلدینگ‌ها `holdings` · شرکت‌ها `companies` · ساختار سازمانی `organization/[segments|departments]` · واژگان فرد و استخدام `person-vocabulary/[kind]` · واژگان شاخص `indicator-vocabulary/[kind]` · مشخصات شغل `positions/[job-titles]` (+ نمای درختی سلسله‌مراتب) · پست‌های سازمانی `hr/work-posts` · مسیرهای ورود `hr/entry-paths` · پروفایل افراد `hr/people` · تگ‌ها `tags` (+ فیلتر افراد بر اساس تگ) · شاخص‌ها و دوره `indicators` و `jalali-periods` · اشتراک محتوا `content-sharing` · اتصال فرد و شغل `hr/assignments` · شبکه‌ی قابلیت‌ها `capability-network` · شایستگی‌ها `competencies` (+ `relations` برای سطح مورد انتظار پست و امتیاز افراد) · کانون ارزیابی: ابزارها `assessment-tools/[kind]`، کمیته‌ها `assessment-committees`، انتصاب فرد به کانون `assessment-plans`، شرکت‌کنندگان `assessment-participants`، کارنامه‌ها و نتایج `assessment-results` (ثبت / لیست / نمرات نهایی)، ارزیابی کیفیت کانون `assessment-center-evaluations` · آموزش و توسعه: نمای کلان `learning`، برنامه‌ی سالانه `learning/plans`، مسیرهای یادگیری `learning/paths`، کاتالوگ دوره‌ها `learning/courses` (+ `coverage` الگوی آموزشی گروه‌ها)، اجرای دوره‌ها `learning/runs` (جلسات، ثبت‌نام، حضور و غیاب، ارزشیابی، لایسنس اسپات‌پلیر) · مخزن استعداد `talent-pool` (لیست، پرونده، نمودارها، رتبه‌بندی، گزارش مدیریتی، چاپ/CSV، گواهی) · مسیر مدیر شدن `manager-journey`.
منو و داشبورد بر اساس مجوزهای نقش فیلتر می‌شوند؛ داشبورد ادمین هلدینگ/شرکت تجمیع و مقایسه‌ی شرکت‌های محدوده‌ی خود را نشان می‌دهد.

**پنل ارزیاب `/assessor`:** داشبورد (برنامه‌های فعال، کارهای معوق، درصد تکمیل) · برنامه‌های تخصیص‌یافته `programs` (+ ثبت نتیجه برای هر شرکت‌کننده و ابزار) · تاریخچه‌ی ارزیابی‌های خودش `history`.

**پنل شخصی `/viewer`** (جایگزین تعریف قبلی، D-1700..D-1711): پنل هر فرد پس از اتصال حساب به پرونده‌اش — خانه، اطلاعات شغلی من، کارنامه‌ی من (بدون عدد)، آموزش و توسعه‌ی من (+ لایسنس SpotPlayer)، ساماندهی و پایش من، ارتباط با رئیس مرکز، نظر درباره‌ی سامانه؛ هر بخش با مجوز `viewer.*` خودش. تعریف قبلی زیر برای مرجع می‌ماند و اجرا نمی‌شود.

~~**پنل مشاهده‌گر `/viewer`:**~~ داشبورد با سه بخش «سنجش و ارزیابی»، «آموزش و توسعه»، «ساماندهی و پایش» (انتصابات، هسته‌های مدیریتی، محتوای اشتراکی) · برنامه‌های ارزیابی `plans` · گزارش‌های مدیریتی `reports` (+ خروجی CSV با ثبت ممیزی) · محتوای اشتراکی `shared-contents` · راهنمای SpotPlayer `spot-player`. همه فقط‌خواندنی.

---

## ۸. معماری کد

```
app/                      ← فقط routing و صفحه‌های نازک (Server Component)
  (public)/ (admin)/ (assessor)/ (viewer)/ api/
modules/<domain>/         ← هر دامنه: schema.ts (zod) · service.ts (منطق + Prisma) · mappers.ts · ui/*
  org/ hr/ competency/ assessment/ learning/ talent-pool/ manager-journey/ capability/ content/ fields/ auth/ audit/
lib/                      ← پایه‌ها: db, auth, access(scope), errors, date-fa, normalize, sms, storage, csv/print
components/ui/            ← کامپوننت‌های پایه: DataTable, FormField, Select (جست‌وجودار), PersianDatePicker,
                            LoadingButton, ConfirmDialog, Icons, PageHeader, EmptyState, ErrorState
prisma/schema.prisma      ← مدل داده (بخش ۵)
scripts/                  ← seed, migrate-from-mongo
tests/ e2e/
```

قواعد:
- **CRUD عمومی:** یک سازنده‌ی مشترک برای route handlerهای لیست/ایجاد/جزئیات/ویرایش/حذف (دسترسی + zod + scope + لاگ ممیزی + نگاشت خطای یکتا به ۴۰۹ فارسی + جلوگیری از حذف وابسته). دیکشنری‌های ساده فقط با پیکربندی ساخته شوند.
- خطای سرور هرگز متن داخلی (`error.message`) را به کاربر برنگرداند؛ فقط پیام فارسی + لاگ سرور.
- هر دکمه‌ی ثبت حالت loading/disabled دارد؛ فرم‌ها بعد از خطای اعتبارسنجی به اولین فیلد خطادار اسکرول می‌کنند.
- طراحی کاملاً واکنش‌گرا (موبایل تا دسکتاپ)، سه رنگ رسمی برند به‌صورت token قابل تغییر.

---

## ۹. فازهای ساخت (به همین ترتیب)

| فاز | محتوا |
|---|---|
| 0 | اسکلت: Next + TS + Tailwind + RTL + فونت + Prisma + Postgres (Docker) + lint/test/CI + کامپوننت‌های پایه + `lib` پایه |
| 1 | احراز هویت (رمز + OTP، ثبت‌نام، فراموشی رمز)، middleware، کاربران، نقش‌ها و مجوزها، لاگ ممیزی، داشبورد خالی ادمین |
| 2 | فیلدساز پویا با نسخه‌بندی و دسترسی نقش‌محور |
| 3 | دیکشنری‌ها: دسته، واژگان فردی، واژگان شاخص، دوره‌ی شمسی، مسیر ورود |
| 4 | ساختار سازمانی: هلدینگ، شرکت، بخش، دپارتمان، سمت، سطح مدیریتی، پست سازمانی + محدوده‌ی ادمین هلدینگ/شرکت |
| 5 | منابع انسانی: پروفایل فرد (با آپلود عکس/رزومه)، انتصاب با تاریخچه، تگ درختی |
| 6 | شایستگی‌ها، سطوح، انتظار پست، امتیاز فرد، گزارش شکاف |
| 7 | کانون ارزیابی کامل + پنل ارزیاب |
| 8 | توسعه و یادگیری: کاتالوگ، اجرا و ثبت‌نام، برنامه‌ریزی کلان (مسیر، برنامه‌ی سالانه، نمای کلان)، پیشنهاد از گپ + برنامه‌ی توسعه‌ی فردی، پنل فرد، اثربخشی |
| 9 | مخزن استعداد: پرونده، نمودارها، رتبه‌بندی، گزارش، چاپ/CSV، گواهی QR |
| 10 | مسیر مدیر شدن، شبکه‌ی قابلیت‌ها، اشتراک محتوا |
| 11 | پنل مشاهده‌گر + ممیزی گزارش‌ها |
| 12 | مهاجرت داده از Mongo + تست تطبیق |
| 13 | E2E کامل همه‌ی نقش‌ها، بازبینی امنیت (Route/API/فیلد)، بهینه‌سازی کوئری‌ها، مستندات استقرار |

---

## ۱۰. تعریف انجام (برای هر فاز)

- [ ] همه‌ی موجودیت‌ها و صفحه‌های فاز ساخته شده و از منو در دسترس‌اند.
- [ ] مجوز هر صفحه/API تعریف و در کاتالوگ ثبت شده؛ محدوده‌ی هلدینگ/شرکت رعایت شده.
- [ ] حذف رکورد وابسته ممنوع با پیام فارسی؛ کلیدهای یکتا با پیام ۴۰۹ فارسی.
- [ ] تست واحد برای قواعد محاسباتی فاز؛ تست API برای ۴۰۱/۴۰۳/محدوده؛ تست E2E برای مسیر اصلی هر نقش.
- [ ] `lint`، `typecheck`، `test`، `e2e` سبز؛ commit با پیام روشن؛ `docs/PROGRESS.md` به‌روز.
- [ ] seed داده‌ی نمونه برای فاز (تا E2E و دمو داده داشته باشند).

---

## ۱۱. اطلاعات محیط

```
DATABASE_URL=postgresql://…
JWT_SECRET=…
MELIPAYAMAK_USERNAME=…  MELIPAYAMAK_PASSWORD=…  MELIPAYAMAK_FROM=…
MELIPAYAMAK_PATTERN_ID=…  MELIPAYAMAK_WSDL_URL=https://api.payamak-panel.com/post/Send.asmx?wsdl
SMS_DRIVER=console|melipayamak     ← در توسعه و تست «console» (پیامک واقعی ارسال نشود)
UPLOAD_DIR=…
NEXT_PUBLIC_SITE_URL=https://rava-academy.ir
PORT=3012
```

کار را از **فاز ۰** شروع کن.
