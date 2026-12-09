@AGENTS.md

# مرکز رشد و توسعه — rewrite (Next.js + TypeScript + PostgreSQL)

Talent-management / HR-development platform for a holding group. Persian UI, RTL, Jalali dates.
The full specification is `docs/SPEC.md` (source of truth).
The business logic from the official bylaws («نظام جامع توسعه مدیریت») and its gaps vs the spec: `docs/DOMAIN.md`.
Designs of the large modules (supersede the matching SPEC sections): `docs/design/assessment.md` (phases 6–7),
`docs/design/learning.md` (phase 8), `docs/design/organizing.md` (phase 9), `docs/design/dashboard.md` (`/admin`).
End-to-end test story + open bylaw questions: `docs/scenario.md` (`scripts/scenario.ts`, builds only through services — D-1201).
Data-entry Excel templates: `docs/data-entry/` (rebuild: `scripts/data-entry/`; import: `scripts/import-data-entry.ts` — D-1202, D-2101).
The old Mongo/JS app (reference only) is `D:\Work\followup\rava-academy\rava-academy\releases\20260806161310`.

## Rules

- Work phase by phase (docs/PROGRESS.md). Record every non-obvious choice in docs/DECISIONS.md.
- After each phase: `npm run lint`, `npm run typecheck`, `npm test`, `npm run e2e` all green → commit → update PROGRESS.
- No duplicated code: icons only from `components/ui/icons.tsx`; field styling from `fieldClass`; dates via
  `lib/date-fa.ts`; normalization via `lib/normalize.ts`; validation via `lib/zod.ts` (`z` + `zText`, `zMobile`, …);
  errors via `lib/errors.ts` (`AppError`, `registerTableLabels`/`registerFieldLabels`); route handlers wrapped in
  `handle()` from `lib/http.ts`.
- Every list table (`DataTable`) gets a details popup: mark the main column `meta: { primary: true }` (people: name)
  and pass `details={{ title, render, footer }}`; clicking the main field opens the record's details (D-507).
- Files stay under ~500 lines. No CDN. Secrets only in `.env` (never committed).
- Never return internal error messages to users — `toAppError` turns unknown errors into a generic Persian 500.

## Layout

- `app/` thin routes; `modules/<domain>/{schema,service,mappers}.ts` + `ui/`; `lib/` foundations;
  `components/ui/` base components; `prisma/schema.prisma`; `scripts/` (seed, prepare-test-db, migrate-from-mongo);
  `tests/unit`, `tests/integration` (real Postgres test DB, `resetDb()`), `e2e/` (Playwright on a production build in `.next/e2e`, own `_e2e` DB; `next dev` may keep running — D-719).
- Next 16: middleware is `proxy.ts`; error boundaries receive `retry` (not `reset`); route types via `next typegen`.
