# پرامپت مدل‌سازی معماری سامانه

> این متن را کامل به یک هوش مصنوعی دیگر بدهید. همه‌ی اطلاعات لازم داخل خود پرامپت است.

---

تو یک معمار نرم‌افزار ارشد هستی. می‌خواهم معماری سامانه‌ای را که توضیح می‌دهم **مدل‌سازی و مستند** کنی. سامانه از قبل ساخته شده است؛ کار تو طراحی از صفر نیست، بلکه **ترسیم دقیق همین معماری موجود**، نشان دادن مرزها و وابستگی‌ها، و در پایان پیشنهاد بهبود است. هر جا اطلاعات کافی نبود، فرض نساز؛ آن را در بخش «پرسش‌های باز» بنویس.

## ۱. سامانه چیست

«مرکز رشد و توسعه»: سامانه‌ی مدیریت استعداد و توسعه‌ی منابع انسانی یک گروه هلدینگ (چند شرکت زیرمجموعه). مبنای کسب‌وکار آن آیین‌نامه‌ی «نظام جامع توسعه مدیریت» است. چرخه‌ی اصلی:

**شناسایی فرد → اتصال به پست سازمانی → سنجش شایستگی در کانون ارزیابی → کارنامه و شکاف شایستگی → آموزش و توسعه‌ی فردی → گواهینامه‌ی شایستگی‌های حرفه‌ای → عضویت در هسته‌های تخصصی / جانشین‌پروری → گزارش و داشبورد مدیریتی.**

- رابط کاربری کاملاً فارسی، راست‌به‌چپ، تاریخ شمسی (منطقه‌ی زمانی تهران).
- سه پنل: **مدیریت** `/admin` (اصلی)، **ارزیاب** `/assessor` (ثبت نمره‌ی شرکت‌کنندگان کانون)، **مشاهده‌گر** `/viewer` (فقط‌خواندنی، حتی در سطح API).
- سامانه بازنویسی یک نسخه‌ی قدیمی MongoDB/JavaScript است؛ یک اسکریپت مهاجرت داده از Mongo به Postgres وجود دارد (`legacyId` روی جدول‌ها).

## ۲. پشته‌ی فناوری

- **Next.js 16** (App Router، React 19، Server Components، route handlers). در این نسخه middleware با نام `proxy.ts` است. سامانه یک **مونولیت ماژولار** است: فرانت و API در یک برنامه.
- **TypeScript**، **PostgreSQL** با **Prisma 7** (generator `prisma-client` و driver adapter `@prisma/adapter-pg`). ۷۲ مدل، حدود ۱۰۶ route handler در API.
- اعتبارسنجی: **zod 4** (مشترک بین فرم و API)؛ فرم‌ها: react-hook-form.
- جدول‌ها: TanStack Table 8؛ نمودارها: Chart.js؛ اعلان‌ها: sonner؛ آیکن‌ها: lucide؛ استایل: Tailwind با کامپوننت‌های پایه‌ی محلی به سبک shadcn (بدون Radix).
- احراز هویت: رمز عبور (bcrypt) یا **OTP پیامکی**؛ نشست با **JWT در کوکی** (jose). پیامک از طریق درایور `console` (توسعه) یا سرویس SOAP «ملی‌پیامک».
- فایل‌ها: ذخیره روی دیسک محلی (`UPLOAD_DIR`) با آپلود دومرحله‌ای (ابتدا فایل موقت، سپس اتصال به رکورد)؛ QR برای استعلام گواهی.
- بدون CDN؛ فونت و همه‌چیز محلی. استقرار: Docker / `docker-compose` با PostgreSQL 16 (در توسعه‌ی محلی PostgreSQL 18 ویندوز).
- تست: Vitest (unit + integration روی پایگاه‌داده‌ی واقعی تست)، Playwright (E2E روی build تولیدی با پایگاه‌داده‌ی جداگانه).

## ۳. لایه‌بندی کد

```
proxy.ts                 ← بررسی خوش‌بینانه‌ی JWT برای /admin|/assessor|/viewer و APIها؛ مسدود کردن نوشتن در /api/viewer
app/                     ← routeهای نازک: صفحه‌ها (Server Components) و app/api/**/route.ts
modules/<domain>/        ← منطق دامنه: schema.ts (zod + DTO)، service.ts (Prisma + قواعد)، routes.ts، ui/ (کامپوننت‌های کلاینت)
lib/                     ← زیرساخت مشترک
components/ui, shell     ← کامپوننت‌های پایه، پوسته‌ی پنل و منو
prisma/schema.prisma     ← مدل داده و migrationها
scripts/                 ← seed، آماده‌سازی DB تست، مهاجرت از Mongo، سناریوی کامل (فقط از طریق serviceها)
```

زیرساخت‌های مشترک در `lib/`:

- `access.ts`: `requirePage` (صفحه) و `requireAccess` (API). بررسی قطعی نقش، فعال بودن و مجوز با خواندن کاربر از DB انجام می‌شود.
- `crud.ts`: کارخانه‌ی `crudRoutes()`. هر ماژول یک `CrudService` (list/get/create/update/remove) پیاده می‌کند و این کارخانه کارهای زیر را خودش انجام می‌دهد: کنترل دسترسی، اعتبارسنجی zod، ثبت ممیزی، و پاسخ‌های استاندارد.
- `http.ts`: `handle()` دور همه‌ی route handlerها.
- `errors.ts`: `AppError` و نگاشت خطای Prisma به پیام فارسی (P2002 → ۴۰۹ «تکراری»، P2003 → ۴۰۹ «در X استفاده شده»). خطای ناشناخته به یک ۵۰۰ عمومی فارسی تبدیل می‌شود و پیام داخلی هرگز به کاربر برنمی‌گردد.
- `audit.ts`: جدول `AdminChangeLog` (تغییرات ادمین) و `ReportAuditLog` (خروجی گزارش‌ها).
- `permissions.ts`: کاتالوگ مجوزها و نقش‌ها.
- `normalize.ts`: یکسان‌سازی حروف عربی/فارسی، ارقام و نیم‌فاصله برای تشخیص تکرار.
- `date-fa.ts`: تاریخ شمسی. تاریخ‌های «فقط روز» به‌صورت نیمه‌شب UTC ذخیره می‌شوند.
- `storage/`، `sms/`، `rate-limit.ts`، `csv.ts` (خروجی با BOM و خنثی‌سازی فرمول)، `signed-token.ts`، `env.ts` (اعتبارسنجی متغیرهای محیطی).

## ۴. دسترسی و نقش‌ها

- نقش‌های سیستمی: `super_admin`، `holding_admin`، `company_admin`، `assessor`، `viewer` (+ نقش‌های سفارشی با ماتریس مجوز).
- مجوزها: `admin.dashboard, admin.users, admin.roles, admin.field_builder, admin.categories, admin.holdings, admin.companies, admin.org_structure, admin.job_positions, admin.person_vocabulary, admin.indicators, admin.hr_core, admin.capability_network, admin.content, admin.competencies, admin.assessment_center, admin.assessment_finance, admin.learning_development, admin.organizing, admin.talent_pool, admin.manager_journey, admin.holding_panel, assessor.panel, viewer.panel`.
- بعضی مجوزها «فقط ادمین کل» هستند و قابل اعطا به نقش دیگر نیستند. دسترسی به هر پنل از مجوزها مشتق می‌شود.
- محدوده‌ی داده (هلدینگ/شرکت) برای نقش‌های غیر از ادمین کل **طراحی شده ولی هنوز همه‌جا اعمال نشده است**.
- `tokenVersion` روی کاربر: تغییر رمز یا نقش، یا غیرفعال‌سازی کاربر، همه‌ی JWTهای قبلی را باطل می‌کند.

## ۵. ماژول‌های دامنه (۳۶ ماژول) و دسته‌بندی منو

| حوزه | ماژول‌ها |
| --- | --- |
| **مدیریت سامانه** | auth، users، roles، audit، person-vocabulary (۱۰+ واژگان؛ استان → شهرستان سلسله‌مراتبی)، فیلدهای پویا (`DynamicFieldDefinition` + نسخه‌ها) |
| **هسته‌ی اصلی (منابع انسانی)** | people (`PersonProfile`)، person-events، org-units (درخت سازمانی شامل هلدینگ و شرکت)، job-families، job-titles، positions، work-posts (صندلی سازمانی)، assignments (اتصال فرد ↔ پست با تاریخچه)، entry-paths (نحوه‌ی ورود به مرکز: نوع ورود + گروه‌های شغلی هدف) |
| **سنجش و ارزیابی** | rating-scales، competencies (+ شاخص‌های رفتاری)، competency-models (به ازای گروه شغلی × نحوه‌ی ورود)، assessors (بانک ارزیابان)، assessment-tools (بانک ابزار و تمرین)، assessment-centers (کانون: تمرین‌ها، ارزیاب‌ها)، assessment-candidates، assessment-ratings، center-reviews (ارزیابی کیفیت کانون)، report-card (کارنامه)، assessment-finance (قرارداد، هزینه‌ی هر فرد، تسهیم هزینه‌ی مشترک) |
| **آموزش و توسعه** | learning-courses (کاتالوگ)، learning-runs (اجرا، جلسه، ثبت‌نام، حضور و غیاب، ارزشیابی)، learning-paths، learning-plans (برنامه‌ی سالانه با اهداف واحدها)، development-plans (برنامه‌ی توسعه‌ی فردی از روی شکاف شایستگی) |
| **ساماندهی و پایش** | governance-decisions (مصوبات ارکان)، certificates (گواهینامه‌ی شایستگی‌های حرفه‌ای + رویدادها + استعلام عمومی)، cores (هسته‌های تخصصی: عضویت، برنامه، پیشنهاد)، succession (نیاز مدیریتی ↔ نامزد)، organizing |
| **شبکه‌ی قابلیت‌ها** | مخزن استعداد (talent-pool) |
| **داشبورد** | dashboard (شاخص‌های کلیدی و نمودارهای تجمیعی) |

## ۶. مدل داده: موجودیت‌ها و ارجاع‌ها (A → B یعنی A به B کلید خارجی دارد)

```
User → Role, Assessor          AdminChangeLog/ReportAuditLog/UploadArtifact → User
PersonVocabularyItem → PersonVocabularyItem (parent)
PersonProfile → PersonVocabularyItem (×10), UploadArtifact, Assessor
OrgUnit → OrgUnit (درخت), PersonVocabularyItem
JobTitle → JobFamily           WorkPost → JobTitle, OrgUnit
AssignmentEntryPath ← EntryPathJobFamily → JobFamily
PersonJobAssignment → PersonProfile, WorkPost, AssignmentEntryPath   (تاریخچه؛ effectiveTo=null یعنی جاری)
RatingScaleLevel → RatingScale  Competency → RatingScale  CompetencyIndicator → Competency
CompetencyModel → JobFamily, AssignmentEntryPath   CompetencyModelItem → CompetencyModel, Competency
Assessor → PersonProfile, User, Competency
AssessmentToolCompetency → AssessmentTool, Competency
AssessmentCenter → AssignmentEntryPath
AssessmentCenterAssessor → AssessmentCenter, Assessor
AssessmentCenterExercise → AssessmentCenter, AssessmentTool   AssessmentExerciseCompetency → Exercise, Competency
AssessmentCandidate → AssessmentCenter, PersonProfile, CompetencyModel, JobTitle, OrgUnit, UploadArtifact, User
AssessmentCandidateAssessor → Candidate, Assessor
AssessmentRating → Candidate, Exercise, Assessor, Competency
AssessmentProfileItem → Candidate, Competency          (نمره‌ی نهایی هر شایستگی = مبنای کارنامه)
CenterReview → Center, Candidate, Assessor; CenterReviewScore → Review, Criterion; CenterReviewToolIssue → Review, Tool
LearningCourse → UploadArtifact; LearningCourse{Competency,Criterion,Family,Link}
LearningRun → Course, EntryPath, LearningPlanItem, User;  LearningSession → Run
LearningEnrollment → Run, PersonProfile;  LearningAttendance → Enrollment, Session
LearningPath → JobFamily; LearningPathStep → Path, Course
LearningPlan; LearningPlanTarget → Plan, OrgUnit; LearningPlanItem → Plan, Course
DevelopmentPlanItem → PersonProfile, AssessmentCandidate, Competency, LearningCourse, LearningEnrollment, User
GovernanceDecision → JobFamily
ProfessionalCertificate → PersonProfile, AssessmentCandidate, GovernanceDecision, JobFamily, ProfessionalCertificate(قبلی)
CertificateEvent → Certificate, GovernanceDecision, User
ExpertCore → JobFamily; CoreMembership → Core, PersonProfile, Certificate; CoreProgram → Core; CoreProgramAttendee
CoreProposal → Core, Program, GovernanceDecision; CoreProposalAuthor → Proposal, PersonProfile
SuccessionNeed → OrgUnit, WorkPost, GovernanceDecision
SuccessionCandidate → Need, PersonProfile, PersonJobAssignment, Certificate
AssessmentContract; AssessmentContractCenter → Contract, Center; AssessmentContractFile → Contract, UploadArtifact
AssessmentCenterCost → Center, Contract, Candidate; AssessmentCostShare → Cost, Candidate
PersonEvent → PersonProfile, User   (رویدادهای پرونده‌ی فرد)
```

قواعد مهم داده:
- حذف رکوردی که جای دیگری استفاده شده ممنوع است (FK با `RESTRICT`). به‌جای حذف، رکورد غیرفعال می‌شود.
- مقادیر غیرفعال در انتخاب‌های جدید نمایش داده نمی‌شوند، ولی در سوابقی که از قبل از آن‌ها استفاده کرده‌اند حفظ می‌شوند.
- یکتایی نام‌ها پس از یکسان‌سازی حروف فارسی و عربی، ارقام و فاصله بررسی می‌شود.
- تاریخچه‌ی انتصاب‌ها حفظ می‌شود.

## ۷. جریان‌های کلیدی که باید نمودار توالی (sequence) بگیرند

1. **ورود:** رمز عبور یا OTP، صدور JWT، بررسی در `proxy.ts`، و بررسی قطعی در `requirePage`/`requireAccess` از DB.
2. **یک درخواست CRUD نمونه:** `route.ts` ← `crudRoutes` ← `requireAccess` ← zod ← `service` ← Prisma ← ممیزی ← پاسخ (و مسیر خطا با `toAppError`).
3. **چرخه‌ی کانون ارزیابی:** تعریف کانون و تمرین‌ها و ارزیاب‌ها ← ثبت شرکت‌کننده (با مدل شایستگی بر اساس گروه شغلی × نحوه‌ی ورود) ← ثبت نمره در پنل ارزیاب ← جلسه‌ی یکپارچه‌سازی ← نمره‌ی نهایی (`AssessmentProfileItem`) ← کارنامه.
4. **از شکاف تا آموزش:** کارنامه ← شکاف شایستگی ← پیشنهاد دوره ← برنامه‌ی توسعه‌ی فردی ← ثبت‌نام در اجرای دوره ← حضور و غیاب و ارزشیابی.
5. **گواهینامه و جانشین‌پروری:** نتیجه‌ی کانون + مصوبه‌ی ارکان ← گواهینامه ← عضویت در هسته‌ی تخصصی / نامزدی جانشینی.
6. **آپلود دومرحله‌ای فایل** و **خروجی CSV با ثبت ممیزی**.

## ۸. خروجی‌هایی که از تو می‌خواهم

همه‌ی نمودارها را با **Mermaid** بکش (یا اگر لازم شد PlantUML C4). برای هر نمودار یک توضیح کوتاه هم بنویس.

1. **C4 – سطح Context:** کاربران (ادمین کل، ادمین هلدینگ/شرکت، ارزیاب، مشاهده‌گر، عموم برای استعلام گواهی) و سامانه‌های بیرونی (سرویس پیامک، پایگاه‌داده‌ی قدیمی Mongo فقط برای مهاجرت).
2. **C4 – سطح Container:** مرورگر، برنامه‌ی Next.js (صفحه‌ها + API + proxy)، PostgreSQL، فایل‌سیستم آپلود، سرویس پیامک، اسکریپت‌های seed و مهاجرت.
3. **C4 – سطح Component** برای برنامه‌ی Next.js: لایه‌های `app` ← `modules` ← `lib` ← Prisma، و جای کنترل دسترسی، اعتبارسنجی، ممیزی و نگاشت خطا.
4. **نقشه‌ی حوزه‌ها (bounded contexts / context map):** شش حوزه‌ی بخش ۵، موجودیت‌های اشتراکی (PersonProfile، JobFamily، AssignmentEntryPath، Competency، GovernanceDecision) و جهت وابستگی بین حوزه‌ها.
5. **ERD به تفکیک حوزه** (نه یک نمودار غول‌آسا): منابع انسانی، شایستگی و کانون، مالی کانون، آموزش، ساماندهی. موجودیت‌های اشتراکی را در هر نمودار با رنگ یا برچسب متمایز کن.
6. **نمودارهای توالی** برای شش جریان بخش ۷.
7. **مدل امنیت و دسترسی:** نقش، مجوز، پنل و محدوده‌ی داده، و نقاط اعمال آن‌ها (proxy، requirePage، requireAccess، سرویس).
8. **نمای استقرار (deployment):** Docker، Postgres، volume آپلودها، متغیرهای محیطی (فقط نام آن‌ها، بدون مقدار)، و محیط‌های dev، test و e2e با سه پایگاه‌داده‌ی جدا.
9. **ارزیابی و پیشنهاد:** نقاط قوت؛ ریسک‌ها (مثلاً اعمال نشدن کامل محدوده‌ی داده، ذخیره‌ی فایل روی دیسک محلی، محدودیت نرخ درون‌حافظه‌ای، مونولیت بودن)؛ و پیشنهادهای مشخص و اولویت‌بندی‌شده. **پیشنهادها را از توصیف وضع موجود جدا نگه دار.**
10. **پرسش‌های باز:** هر جا که از این توضیحات نتیجه‌ی قطعی نمی‌گیری.

## ۹. قیدها

- معماری را آن‌طور که **هست** ترسیم کن؛ بازطراحی فقط در بخش پیشنهادها بیاید.
- نام موجودیت‌ها و ماژول‌ها را دقیقاً همان‌طور که نوشته شده نگه دار (انگلیسی)؛ توضیح‌ها به **فارسی** باشد.
- هیچ مقدار رمز، کلید یا اطلاعات شخصی در خروجی نیاور.
- خروجی را در یک سند Markdown مرتب با فهرست مطالب تحویل بده.
