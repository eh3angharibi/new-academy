@AGENTS.md

# مرکز رشد و توسعه — rewrite (Next.js + TypeScript + PostgreSQL)

Talent-management / HR-development platform for a holding group. Persian UI, RTL, Jalali dates.
The full specification is `docs/SPEC.md` (source of truth).
The business logic from the official bylaws («نظام جامع توسعه مدیریت») and its gaps vs the spec: `docs/DOMAIN.md`.
The old Mongo/JS app (reference only) is `D:\Work\followup\rava-academy\rava-academy\releases\20260806161310`.

## Rules

- Work phase by phase (docs/PROGRESS.md). Record every non-obvious choice in docs/DECISIONS.md.
- After each phase: `npm run lint`, `npm run typecheck`, `npm test`, `npm run e2e` all green → commit → update PROGRESS.
- No duplicated code: icons only from `components/ui/icons.tsx`; field styling from `fieldClass`; dates via
  `lib/date-fa.ts`; normalization via `lib/normalize.ts`; validation via `lib/zod.ts` (`z` + `zText`, `zMobile`, …);
  errors via `lib/errors.ts` (`AppError`, `registerTableLabels`/`registerFieldLabels`); route handlers wrapped in
  `handle()` from `lib/http.ts`.
- Files stay under ~500 lines. No CDN. Secrets only in `.env` (never committed).
- Never return internal error messages to users — `toAppError` turns unknown errors into a generic Persian 500.

## Layout

- `app/` thin routes; `modules/<domain>/{schema,service,mappers}.ts` + `ui/`; `lib/` foundations;
  `components/ui/` base components; `prisma/schema.prisma`; `scripts/` (seed, prepare-test-db, migrate-from-mongo);
  `tests/unit`, `tests/integration` (real Postgres test DB, `resetDb()`), `e2e/` (Playwright, own `_e2e` DB).
- Next 16: middleware is `proxy.ts`; error boundaries receive `retry` (not `reset`); route types via `next typegen`.
