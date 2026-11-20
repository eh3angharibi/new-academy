# مرکز رشد و توسعه

سامانه‌ی مدیریت استعداد و توسعه‌ی منابع انسانی (بازنویسی با Next.js، TypeScript و PostgreSQL).

## راه‌اندازی توسعه

1. Node.js 22 و PostgreSQL 16+ (یا `docker compose up -d postgres`).
2. `cp .env.example .env` و پر کردن `DATABASE_URL`، `DATABASE_URL_TEST` و `JWT_SECRET`.
3. `npm install` → `npx prisma migrate dev` → `npm run db:seed` → `npm run dev` (پورت 3012).

## دستورها

| دستور               | کار                                                                       |
| ------------------- | ------------------------------------------------------------------------- |
| `npm run lint`      | ESLint                                                                    |
| `npm run typecheck` | تولید کلاینت Prisma و انواع مسیر + `tsc --noEmit`                         |
| `npm test`          | تست‌های واحد و یکپارچه (Vitest؛ یکپارچه به `DATABASE_URL_TEST` نیاز دارد) |
| `npm run e2e`       | تست‌های Playwright (دیتابیس `<test>_e2e` را می‌سازد و seed می‌کند)        |
| `npm run check`     | همه‌ی موارد بالا                                                          |

مستندات: [docs/PROGRESS.md](docs/PROGRESS.md) · [docs/DECISIONS.md](docs/DECISIONS.md)
