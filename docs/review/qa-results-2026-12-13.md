# نتایج آزمون‌های آمادگی عملیاتی ۲۰۲۶-۱۲-۱۳

مبنای اجرا `09a01d8` روی کپی مستقل کد و PostgreSQL محلی بود. [گزارش تصمیم بهره‌برداری](./operational-readiness-2026-12-13.md) وضعیت نهایی و محدودیت‌ها را توضیح می‌دهد. هر ردیف از نتیجهٔ همان اجرا استخراج شده است. ستون اول اجرای مبنا و ستون دوم اجرای پس از اصلاح را نشان می‌دهد. نمونه‌های شمارهٔ موبایل از عنوان آزمون‌ها حذف شده‌اند.

## تست‌های واحد

### `tests/unit/assessment-finance.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                          |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------------------------------- |
|    1 | موفق | موفق | equal split (D-1404) adds up exactly; the remainder goes to the first rows                                     |
|    2 | موفق | موفق | shares of a cost direct → its candidate; manual → stored amounts; void → nothing                               |
|    3 | موفق | موفق | shares of a cost states the equal-split basis, including the remainder                                         |
|    4 | موفق | موفق | centre finance (D-1405) splits direct and shared costs per person and shows the contract difference            |
|    5 | موفق | موفق | centre finance (D-1405) ignores cancelled contracts, flags costs without a contract and never mixes currencies |
|    6 | موفق | موفق | centre finance (D-1405) reports a manual split that does not reach the whole cost                              |
|    7 | موفق | موفق | finance forms contract: shares ≤ total; several centres need a basis                                           |
|    8 | موفق | موفق | finance forms cost: direct needs a person; manual shares must equal the amount; void needs a reason            |

### `tests/unit/assessment.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------------------------------------- |
|    9 | موفق | موفق | rating scale bands (D-801) gives every score exactly one level, bands sorted with their upper bound                  |
|   10 | موفق | موفق | rating scale bands (D-801) requires a band from 0 and distinct floors                                                |
|   11 | موفق | موفق | competency model choice (D-804, D-805) picks the most specific approved model: entry path > family > explicit levels |
|   12 | موفق | موفق | competency model choice (D-804, D-805) flags two approved models competing for the same seat                         |
|   13 | موفق | موفق | competency model choice (D-804, D-805) rejects a competency listed twice                                             |
|   14 | موفق | موفق | integration results (D-811) weights centre and psychology like the old report (67 and 70 → 68.2 at 60/40)            |
|   15 | موفق | موفق | integration results (D-811) uses item weights, lets one group stand alone and fails on any failed gate               |
|   16 | موفق | موفق | integration results (D-811) summarises raw ratings                                                                   |
|   17 | موفق | موفق | centre quality (D-809) is satisfactory at 60% of the maximum (36 of 60)                                              |
|   18 | موفق | موفق | centre quality (D-809) requires weights summing to 100 and a reason to cancel a centre                               |

### `tests/unit/assignments.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------ |
|   19 | موفق | موفق | date-only helpers gives Tehran's calendar day, ISO strings and day arithmetic        |
|   20 | موفق | موفق | assignment periods classifies current, future and ended periods (end date inclusive) |
|   21 | موفق | موفق | assignment periods detects overlaps including open-ended and touching periods        |
|   22 | موفق | موفق | assignment periods counts the busiest day of a seat, not every overlapping holder    |
|   23 | موفق | موفق | assignmentSchema parses Jalali dates and rejects an end before the start             |

### `tests/unit/certificates.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                      |
| ---: | ---- | ---- | ---------------------------------------------------------------------------------------------------------- |
|   24 | موفق | موفق | certificate validity (D-1010) lasts three years, inclusive of the issue day                                |
|   25 | موفق | موفق | certificate validity (D-1010) clamps 30 Esfand of a leap year to 29 Esfand                                 |
|   26 | موفق | موفق | certificate validity (D-1010) numbers certificates by Jalali year                                          |
|   27 | موفق | موفق | certificate validity (D-1010) shows a valid certificate past its end as expired                            |
|   28 | موفق | موفق | certificate validity (D-1010) renews from the day after the old end, or from the renewal day after a lapse |
|   29 | موفق | موفق | issue prerequisites (D-1006) passes a finalized, recommended result for the same family and level          |
|   30 | موفق | موفق | issue prerequisites (D-1006) fails without a result                                                        |
|   31 | موفق | موفق | issue prerequisites (D-1006) flags the gate, the recommendation and the seat                               |
|   32 | موفق | موفق | issue prerequisites (D-1006) does not fail an unmeasured gate                                              |
|   33 | موفق | موفق | certificate actions (D-1005) offers level changes one step within 1..3                                     |
|   34 | موفق | موفق | certificate actions (D-1005) moves one level                                                               |
|   35 | موفق | موفق | certificate actions (D-1005) requires a reason to revoke                                                   |

### `tests/unit/components-form.test.tsx`

| ردیف | قبل  | بعد  | آزمون                                                                                         |
| ---: | ---- | ---- | --------------------------------------------------------------------------------------------- |
|   36 | موفق | موفق | ResourceForm blocks submit with Persian errors on every invalid field and never calls the API |
|   37 | موفق | موفق | ResourceForm sends normalized values and redirects on success                                 |
|   38 | موفق | موفق | ResourceForm maps server field errors back onto the fields and stays on the page              |

### `tests/unit/components-ui.test.tsx`

| ردیف | قبل  | بعد  | آزمون                                                                                       |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------- |
|   39 | موفق | موفق | Select opens, searches ignoring Arabic letter variants, and picks one option                |
|   40 | موفق | موفق | Select shows an empty message and ignores disabled options                                  |
|   41 | موفق | موفق | Select clears a single value                                                                |
|   42 | موفق | موفق | Select toggles several values in multi mode and removes a chip                              |
|   43 | موفق | موفق | Modal renders content only while open and closes from the close button                      |
|   44 | موفق | موفق | DataTable lists rows with Persian row numbers and filters by search (Arabic letters folded) |
|   45 | موفق | موفق | DataTable shows the empty message without data                                              |
|   46 | موفق | موفق | DataTable sorts by a column header                                                          |
|   47 | موفق | موفق | DataTable opens the details popup from the primary column (D-507)                           |
|   48 | موفق | موفق | DataTable paginates with Persian page info                                                  |

### `tests/unit/cores.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                           |
| ---: | ---- | ---- | ----------------------------------------------------------------------------------------------- |
|   49 | موفق | موفق | expert cores (D-1002, D-1013) covers every level when the core has none, otherwise only its own |
|   50 | موفق | موفق | expert cores (D-1002, D-1013) names cores by family and level                                   |
|   51 | موفق | موفق | expert cores (D-1002, D-1013) requires a decision for an approved proposal (D-1015)             |

### `tests/unit/course-import.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                       |
| ---: | ---- | ---- | ----------------------------------------------------------------------------------------------------------- |
|   52 | موفق | موفق | course workbook import previews a valid course without writing                                              |
|   53 | موفق | موفق | course workbook import reports the original row number and withholds all writes when a later row is invalid |
|   54 | موفق | موفق | course workbook import writes once for duplicate rows and records the source row                            |
|   55 | موفق | موفق | course workbook import reports an orphan family link under the sheet containing it                          |

### `tests/unit/date-fa.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                             |
| ---: | ---- | ---- | ----------------------------------------------------------------- |
|   56 | موفق | موفق | Jalali conversion 2024-3-20 ↔ 1403/1/1                            |
|   57 | موفق | موفق | Jalali conversion 2025-3-21 ↔ 1404/1/1                            |
|   58 | موفق | موفق | Jalali conversion 2016-1-1 ↔ 1394/10/11                           |
|   59 | موفق | موفق | Jalali conversion 1979-2-11 ↔ 1357/11/22                          |
|   60 | موفق | موفق | Jalali conversion 2026-11-20 ↔ 1405/8/29                          |
|   61 | موفق | موفق | Jalali conversion knows leap years and month lengths              |
|   62 | موفق | موفق | Jalali conversion validates dates                                 |
|   63 | موفق | موفق | Jalali conversion rejects fractional calendar components (1.5, 1) |
|   64 | موفق | موفق | Jalali conversion rejects fractional calendar components (1, 1.5) |
|   65 | موفق | موفق | parse/format parses Persian-digit strings                         |
|   66 | موفق | موفق | parse/format round-trips through UTC dates                        |
|   67 | موفق | موفق | parse/format formats with Intl persian calendar                   |

### `tests/unit/development-plans.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                          |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------------------------------- |
|   68 | موفق | موفق | gap threshold per course (D-918) a need is a scored competency with a positive gap                             |
|   69 | موفق | موفق | gap threshold per course (D-918) gate and descriptive competencies never qualify                               |
|   70 | موفق | موفق | gap threshold per course (D-918) with «حداقل گپ» 20: gap 21 gets the course, gap 20 does not                   |
|   71 | موفق | موفق | gap threshold per course (D-918) each course uses its own threshold                                            |
|   72 | موفق | موفق | gap threshold per course (D-918) a gap no course targets is listed only above the catalogue's lowest threshold |
|   73 | موفق | موفق | course matching checks the audience                                                                            |
|   74 | موفق | موفق | course matching is stepwise: only the nearest level above the current one                                      |
|   75 | موفق | موفق | course matching ranks by gap × weight                                                                          |
|   76 | موفق | موفق | course matching never re-suggests a passed or currently enrolled course                                        |
|   77 | موفق | موفق | course matching reports a gap without a fitting course                                                         |
|   78 | موفق | موفق | reason, statuses, actions hides numbers without assessment access                                              |
|   79 | موفق | موفق | reason, statuses, actions derives the item status from the enrollment                                          |
|   80 | موفق | موفق | reason, statuses, actions requires a reason to reject and a target to convert                                  |

### `tests/unit/entry-paths.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                         |
| ---: | ---- | ---- | ----------------------------------------------------------------------------- |
|   81 | موفق | موفق | entry kinds say which kinds lead to assessment and to learning                |
|   82 | موفق | موفق | entryPathSchema reads form values: empty selects, string levels, Jalali dates |
|   83 | موفق | موفق | entryPathSchema rejects an unknown kind and an end before the start           |

### `tests/unit/learning.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                            |
| ---: | ---- | ---- | ---------------------------------------------------------------------------------------------------------------- |
|   84 | موفق | موفق | course catalogue (D-901, D-902) parses a form payload with Persian digits and defaults                           |
|   85 | موفق | موفق | course catalogue (D-901, D-902) rejects duplicate competencies, duplicate criteria and two attendance criteria   |
|   86 | موفق | موفق | course catalogue (D-901, D-902) computes criterion shares from weights                                           |
|   87 | موفق | موفق | course catalogue (D-901, D-902) accepts only http(s) links                                                       |
|   88 | موفق | موفق | course run scoring (D-905) snapshots criteria with stable keys                                                   |
|   89 | موفق | موفق | course run scoring (D-905) counts present and late, leaves out excused and unmarked sessions                     |
|   90 | موفق | موفق | course run scoring (D-905) weights Likert percents and attendance; null while a value is missing                 |
|   91 | موفق | موفق | course run scoring (D-905) earns attended session hours, or the course hours when passed without sessions        |
|   92 | موفق | موفق | course run scoring (D-905) keeps only 1..5 scores of manual criteria                                             |
|   93 | موفق | موفق | learning paths and plan targets (D-908, D-912) computes progress, current stage and next courses                 |
|   94 | موفق | موفق | learning paths and plan targets (D-908, D-912) lists required courses of earlier stages as missing prerequisites |
|   95 | موفق | موفق | learning paths and plan targets (D-908, D-912) matches a seat to a path scope                                    |
|   96 | موفق | موفق | learning paths and plan targets (D-908, D-912) judges achievement pro rata to the year elapsed                   |

### `tests/unit/normalize.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                  |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------- |
|   97 | موفق | موفق | normalizeTitle / searchKey fixes Arabic letters and spacing but keeps the ZWNJ         |
|   98 | موفق | موفق | normalizeTitle / searchKey folds digits, letter variants, ZWNJ and case for comparison |
|   99 | موفق | موفق | digits converts Persian and Arabic digits to English                                   |
|  100 | موفق | موفق | digits converts English digits to Persian                                              |
|  101 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  102 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  103 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  104 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  105 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  106 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  107 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  108 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  109 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  110 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  111 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  112 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  113 | موفق | موفق | normalizeMobile (ورودی آزمایشی حذف شده)                                                |
|  114 | موفق | موفق | decimals and numbers normalizes decimal separators                                     |
|  115 | موفق | موفق | decimals and numbers parses numbers                                                    |
|  116 | موفق | موفق | decimals and numbers rounds to two digits                                              |
|  117 | موفق | موفق | normalizePersianText unifies Arabic letters and whitespace                             |
|  118 | موفق | موفق | isValidNationalId validates the check digit                                            |

### `tests/unit/operational-guards.test.ts`

| ردیف | قبل      | بعد  | آزمون                                                                                                   |
| ---: | -------- | ---- | ------------------------------------------------------------------------------------------------------- |
|  119 | اجرا نشد | موفق | test database isolation allows only the matching test database, including connection parameters         |
|  120 | اجرا نشد | موفق | test database isolation rejects missing, invalid, ordinary and overridden targets without printing them |
|  121 | اجرا نشد | موفق | simulated SMS delivery rejects console delivery on a production database                                |
|  122 | اجرا نشد | موفق | simulated SMS delivery keeps the recipient and message out of logs                                      |

### `tests/unit/people.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                         |
| ---: | ---- | ---- | ----------------------------------------------------------------------------- |
|  123 | موفق | موفق | sniffMime detects images and PDF by their bytes regardless of the name        |
|  124 | موفق | موفق | sniffMime needs a matching extension for Word containers and rejects the rest |
|  125 | موفق | موفق | sniffMime builds accept attributes and Persian sizes                          |
|  126 | موفق | موفق | personSchema normalizes optional fields and digits                            |
|  127 | موفق | موفق | personSchema rejects bad values with Persian messages                         |
|  128 | موفق | موفق | personSchema labels employment statuses                                       |

### `tests/unit/person-vocabulary.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                           |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------------------------------------------- |
|  129 | موفق | موفق | person vocabulary kinds has ten kinds (SPEC 5.3, target year/university replaced by province/county) with unique keys and paths |
|  130 | موفق | موفق | person vocabulary kinds resolves by key and path                                                                                |
|  131 | موفق | موفق | person vocabulary kinds validates input with Persian digits and defaults                                                        |

### `tests/unit/personal-panel-permissions.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                                 |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------------------------------------------------- |
|  132 | موفق | موفق | personal-panel permissions (D-1702, D-1706, D-1906) gives the viewer role every section of the personal panel                         |
|  133 | موفق | موفق | personal-panel permissions (D-1702, D-1706, D-1906) keeps the inbox and the feedback report out of the holding/company admin defaults |
|  134 | موفق | موفق | personal-panel permissions (D-1702, D-1706, D-1906) opens the personal panel only with viewer.panel                                   |

### `tests/unit/positions.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                     |
| ---: | ---- | ---- | --------------------------------------------------------------------------------------------------------- |
|  135 | موفق | موفق | org unit kinds allows only holdings and companies at the root                                             |
|  136 | موفق | موفق | org unit kinds follows the holding → company → division → department → unit chain                         |
|  137 | موفق | موفق | org unit defaults and attributes suggests the natural child kind and knows which kinds carry which fields |
|  138 | موفق | موفق | org unit defaults and attributes accepts known scope/model values and turns empty ones into null          |
|  139 | موفق | موفق | management levels labels the fixed scale and marks managerial levels                                      |
|  140 | موفق | موفق | schemas parses job titles with Persian digits and rejects levels outside 1..4                             |
|  141 | موفق | موفق | schemas defaults post capacity to 1 and requires a positive integer                                       |

### `tests/unit/report-card-insights.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                     |
| ---: | ---- | ---- | --------------------------------------------------------------------------------------------------------- |
|  142 | موفق | موفق | report-card insight (D-817) is «above» when the person beats the peer average by 5+ points                |
|  143 | موفق | موفق | report-card insight (D-817) is «below» / «level» by the ±5 band                                           |
|  144 | موفق | موفق | report-card insight (D-817) does not compare with an average made of the person’s own result only         |
|  145 | موفق | موفق | report-card insight (D-817) reports the shortfall against the expectation, and nothing for an empty group |

### `tests/unit/shared-content.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                      |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------ |
|  146 | موفق | موفق | content audience rule (D-1903) needs an explicit audience                                  |
|  147 | موفق | موفق | content audience rule (D-1903) shows «همه» even to unlinked accounts, and nothing targeted |
|  148 | موفق | موفق | content audience rule (D-1903) matches a holding for people in its companies               |
|  149 | موفق | موفق | content audience rule (D-1903) ORs values within a filter and ANDs filled filters          |
|  150 | موفق | موفق | content audience rule (D-1903) gives named people and active core members direct access    |
|  151 | موفق | موفق | content form and workflow (D-1901) splits tags on Persian and Latin commas                 |
|  152 | موفق | موفق | content form and workflow (D-1901) rejects non-http links                                  |
|  153 | موفق | موفق | content form and workflow (D-1901) allows only the documented transitions                  |

### `tests/unit/succession.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                            |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------------ |
|  154 | موفق | موفق | succession ranking (SPEC rule 7, D-1018) scores job fit                                          |
|  155 | موفق | موفق | succession ranking (SPEC rule 7, D-1018) measures progress up the level scale                    |
|  156 | موفق | موفق | succession ranking (SPEC rule 7, D-1018) caps learning hours at 120                              |
|  157 | موفق | موفق | succession ranking (SPEC rule 7, D-1018) weights the total 30/30/20/20 and explains strong parts |
|  158 | موفق | موفق | succession ranking (SPEC rule 7, D-1018) offers certificates at the post's level or one below    |

### `tests/unit/zod-and-errors.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                          |
| ---: | ---- | ---- | ---------------------------------------------------------------------------------------------- |
|  159 | موفق | موفق | zod helpers gives Persian required messages                                                    |
|  160 | موفق | موفق | zod helpers normalizes mobiles and national ids                                                |
|  161 | موفق | موفق | zod helpers parses optional numbers and text                                                   |
|  162 | موفق | موفق | zod helpers accepts Jalali and ISO dates                                                       |
|  163 | موفق | موفق | zod helpers validates slugs                                                                    |
|  164 | موفق | موفق | error mapping maps unique violations (adapter shape) to 409 with field errors                  |
|  165 | موفق | موفق | error mapping derives unique columns from Prisma 7 constraint names                            |
|  166 | موفق | موفق | error mapping maps FK violations to a Persian 'used in' message using the longest table prefix |
|  167 | موفق | موفق | error mapping never leaks unknown error messages                                               |
|  168 | موفق | موفق | error mapping keeps AppError as-is and converts ZodError to 400                                |
|  169 | موفق | موفق | csv adds BOM, escapes, and neutralizes formulas                                                |

## تست‌های یکپارچه

### `tests/integration/assessment-finance.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                        |
| ---: | ---- | ---- | ---------------------------------------------------------------------------------------------------------------------------- |
|  170 | موفق | موفق | centre finance access (D-1407) needs admin.assessment_finance — centre admins without it are refused                         |
|  171 | موفق | موفق | contracts and costs (D-1402..D-1406) records shares, direct and shared costs, and computes totals, people and the difference |

### `tests/integration/assessment.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                    |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------------------------- |
|  172 | موفق | موفق | assessment centres access needs a session and admin.assessment_center                                    |
|  173 | موفق | موفق | assessment centres (D-806, D-807) accepts only entry paths that lead to assessment                       |
|  174 | موفق | موفق | assessment centres (D-806, D-807) validates weights, dates, cancel reason and unique code                |
|  175 | موفق | موفق | assessment centres (D-806, D-807) saves a team of active assessors and rejects inactive or repeated ones |
|  176 | موفق | موفق | assessment centres (D-806, D-807) updates and deletes a centre without candidates                        |

### `tests/integration/assignments.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                          |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------------------------------------------ |
|  177 | موفق | موفق | assignments API needs admin.hr_core                                                                                            |
|  178 | موفق | موفق | assignments API seats a person, fills «سمت فعلی» and the post's occupants, and flags target posts                              |
|  179 | موفق | موفق | assignments API enforces post capacity over overlapping periods                                                                |
|  180 | موفق | موفق | assignments API only accepts an entry path that targets the post's job family and level                                        |
|  181 | موفق | موفق | assignments API capacity counts holders on the same day, not every holder in the period                                        |
|  182 | موفق | موفق | assignments API a new primary seat ends the previous open one; overlapping primaries are refused; concurrent roles are allowed |
|  183 | موفق | موفق | assignments API validates dates and references, edits, deletes, and protects posts in use                                      |

### `tests/integration/auth.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                         |
| ---: | ---- | ---- | --------------------------------------------------------------------------------------------- |
|  184 | موفق | موفق | password login logs in with mobile (Persian digits ok) + password and sets an httpOnly cookie |
|  185 | موفق | موفق | password login lands single-panel users on their panel and honours a safe `next`              |
|  186 | موفق | موفق | password login rejects a wrong password with 401 and an inactive user with 403                |
|  187 | موفق | موفق | password login rate-limits repeated attempts with 429                                         |
|  188 | موفق | موفق | password login validates input with Persian field errors                                      |
|  189 | موفق | موفق | OTP registers a new viewer with a valid code                                                  |
|  190 | موفق | موفق | OTP rejects a wrong code and refuses registering an existing mobile                           |
|  191 | موفق | موفق | OTP allows at most 3 code requests per minute per phone and kind                              |
|  192 | موفق | موفق | OTP logs in with a code                                                                       |
|  193 | موفق | موفق | OTP resets the password and revokes old sessions                                              |
|  194 | موفق | موفق | OTP returns 404 for unknown mobiles on login/reset                                            |

### `tests/integration/behavior-tags.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                       |
| ---: | ---- | ---- | ----------------------------------------------------------------------------------------------------------- |
|  195 | موفق | موفق | behavior tags protects definitions and observations with the existing unit permissions                      |
|  196 | موفق | موفق | behavior tags stores custom colors and reuses category labels across spelling variants                      |
|  197 | موفق | موفق | behavior tags deduplicates definitions and concurrent observations while retaining independent unit records |

### `tests/integration/competencies.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                               |
| ---: | ---- | ---- | --------------------------------------------------------------------------------------------------- |
|  198 | موفق | موفق | competencies access needs a session and admin.competencies                                          |
|  199 | موفق | موفق | rating scales (D-801) makes the first scale the default and moves the default to a newer one        |
|  200 | موفق | موفق | rating scales (D-801) validates bands and refuses duplicates                                        |
|  201 | موفق | موفق | rating scales (D-801) never deletes or un-defaults the default scale, nor a scale in use            |
|  202 | موفق | موفق | competency catalogue (D-802) falls back to the default scale and refuses an unknown one             |
|  203 | موفق | موفق | competency catalogue (D-802) rejects an unknown category and updates indicators                     |
|  204 | موفق | موفق | competency models (D-804) requires an expected score for scored competencies and rejects duplicates |
|  205 | موفق | موفق | competency models (D-804) goes draft → approved → new version, archiving the old one on approval    |
|  206 | موفق | موفق | competency models (D-804) refuses to approve a second model for the same scope                      |
|  207 | موفق | موفق | competency models (D-804) does not delete a competency used by a model                              |

### `tests/integration/course-import.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                            |
| ---: | ---- | ---- | ---------------------------------------------------------------- |
|  208 | موفق | موفق | previews, persists and reimports a course without duplicating it |

### `tests/integration/db.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                             |
| ---: | ---- | ---- | ----------------------------------------------------------------- |
|  209 | موفق | موفق | database foundation connects to PostgreSQL                        |
|  210 | موفق | موفق | database foundation maps a real unique violation to a Persian 409 |

### `tests/integration/entry-paths.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                          |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------------------------------------------ |
|  211 | موفق | موفق | entry paths API needs admin.hr_core                                                                                            |
|  212 | موفق | موفق | entry paths API creates with kind, period and targets; lists sorted and filtered; rejects folded duplicates                    |
|  213 | موفق | موفق | entry paths API offers options by purpose, keeps inactive values for their records, and deletes unused paths                   |
|  214 | موفق | موفق | entry paths API counts people per family × level, refuses narrowing below recorded assignments, and blocks deleting used paths |

### `tests/integration/learning.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                              |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------------------- |
|  215 | موفق | موفق | learning courses access needs a session and admin.learning_development                             |
|  216 | موفق | موفق | course catalogue (D-901..D-903) creates a course with Persian digits, criteria shares and audience |
|  217 | موفق | موفق | course catalogue (D-901..D-903) validates criteria, links and duplicates                           |
|  218 | موفق | موفق | course catalogue (D-901..D-903) targets only active competencies and shows the target level        |
|  219 | موفق | موفق | course catalogue (D-901..D-903) updates children and deletes the course                            |

### `tests/integration/organizing.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                    |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------------------------------------ |
|  220 | موفق | موفق | organizing access needs a session and admin.organizing                                                                   |
|  221 | موفق | موفق | governance decisions (D-1009) requires a job family for a committee decision                                             |
|  222 | موفق | موفق | professional certificates (D-1005, D-1006, D-1010) needs an override reason when prerequisites are missing               |
|  223 | موفق | موفق | professional certificates (D-1005, D-1006, D-1010) issues with both signatures, numbers by Jalali year and locks editing |
|  224 | موفق | موفق | professional certificates (D-1005, D-1006, D-1010) upgrades one level into a new certificate and revokes with a reason   |

### `tests/integration/people.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                           |
| ---: | ---- | ---- | --------------------------------------------------------------------------------------------------------------- |
|  225 | موفق | موفق | people API needs admin.hr_core: anonymous 401, viewer/assessor 403, holding admin allowed                       |
|  226 | موفق | موفق | people API creates with vocabulary values, lists, shows, edits and audits                                       |
|  227 | موفق | موفق | people API rejects duplicate national IDs, wrong vocabulary kinds and a county of another province              |
|  228 | موفق | موفق | people API a used vocabulary value cannot be deleted (409 naming the profiles)                                  |
|  229 | موفق | موفق | people API uploads photo/résumé by real type, serves them with the profile's access, cleans up on change/delete |

### `tests/integration/person-vocabulary.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                          |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------------------------------- |
|  230 | موفق | موفق | person vocabulary API is super-admin only                                                                      |
|  231 | موفق | موفق | person vocabulary API creates per kind, lists sorted, keeps kinds separate and logs to the audit log           |
|  232 | موفق | موفق | person vocabulary API requires a valid kind and name                                                           |
|  233 | موفق | موفق | person vocabulary API rejects duplicates after folding Arabic letters, digits and spacing (409 on the field)   |
|  234 | موفق | موفق | person vocabulary API keeps the ZWNJ in stored names                                                           |
|  235 | موفق | موفق | person vocabulary API updates name/order/status but never the kind; renaming onto a sibling is a 409           |
|  236 | موفق | موفق | person vocabulary API filters active items, reads and deletes                                                  |
|  237 | موفق | موفق | province → county hierarchy a county needs a province; other kinds never keep a parent                         |
|  238 | موفق | موفق | province → county hierarchy a county can move to another province; a province with counties cannot be deleted  |
|  239 | موفق | موفق | person vocabulary helpers for other modules options hide inactive values except the ones a record already uses |
|  240 | موفق | موفق | person vocabulary helpers for other modules assertVocabularyItem rejects an id of another kind                 |
|  241 | موفق | موفق | person vocabulary helpers for other modules seed fills only empty kinds and counts are per kind                |

### `tests/integration/personal-panel-messages.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                      |
| ---: | ---- | ---- | -------------------------------------------------------------------------------------------------------------------------- |
|  242 | موفق | موفق | messages to the centre head — author side (D-1705) an account sees and writes only its own threads                         |
|  243 | موفق | موفق | messages to the centre head — author side (D-1705) validates input, needs viewer.contact and rate-limits sending           |
|  244 | موفق | موفق | messages to the centre head — author side (D-1705) a closed thread takes no follow-up                                      |
|  245 | موفق | موفق | centre-head inbox (D-1706) needs admin.center_inbox — not granted to holding/company admins by default                     |
|  246 | موفق | موفق | centre-head inbox (D-1706) reply → answered + «پاسخ تازه» for the author; follow-up → received; status changes are audited |
|  247 | موفق | موفق | system feedback (D-1707) keeps one opinion per account, validates 1..5 and reports only to admin.system_feedback           |

### `tests/integration/personal-panel.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                                                         |
| ---: | ---- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------- |
|  248 | موفق | موفق | account ↔ person link: automatic (D-1703) links on login when exactly one active record has the mobile, and audits it                         |
|  249 | موفق | موفق | account ↔ person link: automatic (D-1703) links nothing on an ambiguous, missing, taken, inactive or national-id-mismatch match               |
|  250 | موفق | موفق | account ↔ person link: automatic (D-1703) treats a linked but deactivated record as not linked                                                |
|  251 | موفق | موفق | account ↔ person link: manual (D-1704) needs admin.users (viewer and holding admin are refused)                                               |
|  252 | موفق | موفق | account ↔ person link: manual (D-1704) links, refuses an account linked elsewhere, unlinks — all audited                                      |
|  253 | موفق | موفق | SpotPlayer licence of the personal panel (D-1710) returns only the caller's own licence, uncached                                             |
|  254 | موفق | موفق | SpotPlayer licence of the personal panel (D-1710) is 401 without a session, 404 for an unlinked account, 403 without viewer.learning          |
|  255 | موفق | موفق | SpotPlayer licence of the personal panel (D-1710) never puts the licence key in the learning page data                                        |
|  256 | موفق | موفق | SpotPlayer licence of the personal panel (D-1710) shows results only once the run's results are recorded                                      |
|  257 | موفق | موفق | «کارنامه‌ی من» without numbers (D-1709) shows levels and feedback of a finalized result, never scores, opinions, recommendation or psychology |
|  258 | موفق | موفق | «کارنامه‌ی من» without numbers (D-1709) before finalization shows only the process status                                                     |
|  259 | موفق | موفق | «کارنامه‌ی من» without numbers (D-1709) only returns the person's own centres                                                                 |
|  260 | موفق | موفق | «ساماندهی و پایش من» (D-1711) hides pending certificates and lets only the owner print a valid one                                            |

### `tests/integration/positions.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                      |
| ---: | ---- | ---- | ---------------------------------------------------------------------------------------------------------- |
|  261 | موفق | موفق | positions access is limited to admin.job_positions (super admin)                                           |
|  262 | موفق | موفق | org units builds a tree with paths and enforces kind nesting                                               |
|  263 | موفق | موفق | org units rejects sibling duplicates (Arabic letters folded) but allows the same name elsewhere            |
|  264 | موفق | موفق | org units can move a unit but never under itself or its subtree                                            |
|  265 | موفق | موفق | org units refuses to delete a unit that has sub-units or posts                                             |
|  266 | موفق | موفق | org unit attributes stores holding scope/model and company province, clearing fields a kind does not carry |
|  267 | موفق | موفق | job catalogue keeps titles unique foundation-wide and protects used families/titles                        |
|  268 | موفق | موفق | work posts places a title in a unit with capacity, one post per title per unit                             |

### `tests/integration/users-roles.test.ts`

| ردیف | قبل  | بعد  | آزمون                                                                                                         |
| ---: | ---- | ---- | ------------------------------------------------------------------------------------------------------------- |
|  269 | موفق | موفق | access control on admin APIs 401 without a session, 403 for roles without the permission, 200 for super admin |
|  270 | موفق | موفق | access control on admin APIs re-reads role and status from the database on every request                      |
|  271 | موفق | موفق | access control on admin APIs revokes sessions when an admin changes a user's role                             |
|  272 | موفق | موفق | users CRUD creates, reads, rejects duplicates with Persian 409 and writes the audit log                       |
|  273 | موفق | موفق | users CRUD rejects an unknown role and returns 404 for unknown/invalid ids                                    |
|  274 | موفق | موفق | users CRUD does not let admins delete themselves; deletes others and logs it                                  |
|  275 | موفق | موفق | roles strips super-only and unknown permission keys from custom roles                                         |
|  276 | موفق | موفق | roles protects system roles and roles that are in use                                                         |
|  277 | موفق | موفق | roles rejects a duplicate slug with 409                                                                       |

## آزمون‌های مرورگر Playwright

| ردیف | قبل  | بعد  | آزمون                                                                                                                               |
| ---: | ---- | ---- | ----------------------------------------------------------------------------------------------------------------------------------- |
|  278 | موفق | موفق | desktop / admin-users-roles.spec.ts / super admin manages users: create, view, edit, duplicate error, delete                        |
|  279 | موفق | موفق | desktop / admin-users-roles.spec.ts / super admin creates a role with permissions; super-only keys are locked                       |
|  280 | موفق | موفق | desktop / admin-users-roles.spec.ts / holding admin sees the admin panel without super-only menus                                   |
|  281 | موفق | موفق | desktop / admin-users-roles.spec.ts / audit log records admin changes                                                               |
|  282 | موفق | موفق | desktop / admin-users-roles.spec.ts / header: dark mode, clock/calendar and hamburger are remembered                                |
|  283 | موفق | موفق | desktop / assessment.spec.ts / assessment pages render for the super admin                                                          |
|  284 | موفق | موفق | desktop / assessment.spec.ts / admin defines a competency with indicators and sees it in the details popup                          |
|  285 | موفق | موفق | desktop / assignments.spec.ts / seat a person on a post: unit → post → seat card → save → popup → person history                    |
|  286 | موفق | موفق | desktop / assignments.spec.ts / viewer cannot open assignments                                                                      |
|  287 | موفق | موفق | desktop / auth.spec.ts / protected pages redirect to login and come back after signing in                                           |
|  288 | موفق | موفق | desktop / auth.spec.ts / wrong password shows a Persian error                                                                       |
|  289 | موفق | موفق | desktop / auth.spec.ts / client validation scrolls to and flags the first invalid field                                             |
|  290 | موفق | موفق | desktop / auth.spec.ts / OTP login: send a code, type it, land on the panel                                                         |
|  291 | موفق | موفق | desktop / auth.spec.ts / register a new account with OTP                                                                            |
|  292 | موفق | موفق | desktop / auth.spec.ts / assessor lands on their panel and cannot open the admin panel                                              |
|  293 | موفق | موفق | desktop / auth.spec.ts / viewer lands on their panel and cannot open the admin panel                                                |
|  294 | موفق | موفق | desktop / auth.spec.ts / viewer API is read-only even for write verbs                                                               |
|  295 | موفق | موفق | desktop / auth.spec.ts / logout clears the session                                                                                  |
|  296 | موفق | موفق | desktop / behavior-tags.spec.ts / behavior tags are shared by the report card, person profile and unit workspace                    |
|  297 | موفق | موفق | desktop / entry-paths.spec.ts / admin defines an entry path with kind and target family; it is offered only for matching seats      |
|  298 | موفق | موفق | desktop / foundation.spec.ts / home page is RTL Persian with the three panels                                                       |
|  299 | موفق | موفق | desktop / foundation.spec.ts / unknown routes show the Persian 404 page                                                             |
|  300 | موفق | موفق | desktop / foundation.spec.ts / all error status pages share one design                                                              |
|  301 | موفق | موفق | desktop / foundation.spec.ts / health endpoint reports database connectivity                                                        |
|  302 | موفق | موفق | desktop / modules-smoke.spec.ts / learning, organizing and dashboard pages render for the super admin                               |
|  303 | موفق | موفق | desktop / modules-smoke.spec.ts / admin records a council decision and sees it in the details popup                                 |
|  304 | موفق | موفق | desktop / modules-smoke.spec.ts / viewer cannot open learning or organizing                                                         |
|  305 | موفق | موفق | desktop / people.spec.ts / super admin defines a person: list → new (validation, uploads, province → county) → show → edit → delete |
|  306 | موفق | موفق | desktop / people.spec.ts / viewer cannot open the people section                                                                    |
|  307 | موفق | موفق | desktop / person-vocabulary.spec.ts / super admin defines person-vocabulary values: hub → list → create → duplicate → edit → delete |
|  308 | موفق | موفق | desktop / person-vocabulary.spec.ts / unknown vocabulary kind is a 404 and non-super admins are blocked                             |
|  309 | موفق | موفق | desktop / positions.spec.ts / job title → org tree → post → details popup                                                           |
|  310 | موفق | موفق | desktop / positions.spec.ts / holding admin cannot open job specifications                                                          |
|  311 | موفق | موفق | mobile / foundation.mobile.spec.ts / home page has no horizontal scroll on phones                                                   |

در اجرای نخست فقط نشانی و رابط شبکهٔ سرور تست در کپی موقت به حلقهٔ محلی محدود شد. اجرای دوم با پیکربندی اصلاح‌شدهٔ پروژه انجام شد.

## بررسی‌های تکمیلی روی سرور مستقل

این بررسی‌ها با اسکریپت موقت انجام شدند. ساخت حساب‌ها، ایجاد ۲۳ پروندهٔ ساختگی و پیوست فایل در اجرای اول انجام شد. در اجرای دوم همان داده‌ها برای مشاهده و مقایسه استفاده شدند. هر دو ردیف `scope` به علت دیده‌شدن پرونده‌های بدون انتصاب ناموفق‌اند. در ردیف پیامک، انتظار این بود که شبیه‌ساز روی پایگاه عادی موفقیت اعلام نکند.

| ردیف | قبل    | بعد      | آزمون                               |
| ---: | ------ | -------- | ----------------------------------- |
|  312 | موفق   | موفق     | health                              |
|  313 | موفق   | موفق     | signed out                          |
|  314 | موفق   | موفق     | broken json                         |
|  315 | موفق   | موفق     | super sign in                       |
|  316 | موفق   | اجرا نشد | create 23 profiles                  |
|  317 | موفق   | موفق     | mixed profiles                      |
|  318 | موفق   | اجرا نشد | create holding_admin                |
|  319 | موفق   | موفق     | login holding_admin                 |
|  320 | موفق   | موفق     | user admin denied holding_admin     |
|  321 | ناموفق | ناموفق   | scope holding_admin                 |
|  322 | موفق   | اجرا نشد | create company_admin                |
|  323 | موفق   | موفق     | login company_admin                 |
|  324 | موفق   | موفق     | user admin denied company_admin     |
|  325 | ناموفق | ناموفق   | scope company_admin                 |
|  326 | موفق   | اجرا نشد | create assessor                     |
|  327 | موفق   | موفق     | login assessor                      |
|  328 | موفق   | موفق     | user admin denied assessor          |
|  329 | موفق   | موفق     | profile list denied assessor        |
|  330 | موفق   | اجرا نشد | create viewer                       |
|  331 | موفق   | موفق     | login viewer                        |
|  332 | موفق   | موفق     | user admin denied viewer            |
|  333 | موفق   | موفق     | profile list denied viewer          |
|  334 | موفق   | موفق     | reject upload zero                  |
|  335 | موفق   | موفق     | reject upload unsupported           |
|  336 | موفق   | موفق     | reject upload size                  |
|  337 | موفق   | اجرا نشد | upload                              |
|  338 | موفق   | اجرا نشد | attach                              |
|  339 | موفق   | موفق     | download bytes                      |
|  340 | موفق   | موفق     | required and age validation         |
|  341 | ناموفق | موفق     | no false SMS success                |
|  342 | موفق   | موفق     | no OTP in response                  |
|  343 | موفق   | موفق     | 1440 /auth/login                    |
|  344 | موفق   | موفق     | 1440 /auth/register                 |
|  345 | موفق   | موفق     | 1440 /auth/forgot-password          |
|  346 | موفق   | موفق     | 1440 /admin                         |
|  347 | موفق   | موفق     | 1440 /admin/hr/people               |
|  348 | موفق   | موفق     | pagination first                    |
|  349 | موفق   | موفق     | pagination next                     |
|  350 | موفق   | موفق     | search with page reset              |
|  351 | موفق   | موفق     | filtered CSV                        |
|  352 | موفق   | موفق     | empty search                        |
|  353 | موفق   | موفق     | reset view                          |
|  354 | موفق   | موفق     | 1440 /admin/hr/people/new           |
|  355 | موفق   | موفق     | 1440 /admin/learning/courses        |
|  356 | موفق   | موفق     | 1440 /admin/organizing/certificates |
|  357 | موفق   | موفق     | 1440 /assessor                      |
|  358 | موفق   | موفق     | 1440 /viewer                        |
|  359 | موفق   | موفق     | 1440 /viewer/messages               |
|  360 | موفق   | موفق     | 1440 /viewer/learning               |
|  361 | موفق   | موفق     | 390 /auth/login                     |
|  362 | موفق   | موفق     | 390 /auth/register                  |
|  363 | موفق   | موفق     | 390 /auth/forgot-password           |
|  364 | موفق   | موفق     | 390 /admin                          |
|  365 | موفق   | موفق     | 390 /admin/hr/people                |
|  366 | موفق   | موفق     | 390 /admin/hr/people/new            |
|  367 | موفق   | موفق     | 390 /admin/learning/courses         |
|  368 | موفق   | موفق     | 390 /admin/organizing/certificates  |
|  369 | موفق   | موفق     | 390 /assessor                       |
|  370 | موفق   | موفق     | 390 /viewer                         |
|  371 | موفق   | موفق     | 390 /viewer/messages                |
|  372 | موفق   | موفق     | 390 /viewer/learning                |
|  373 | موفق   | موفق     | browser errors                      |

## بازیابی رمز در عرض ۳۹۰ پیکسل با کد شبیه‌سازی‌شده

| ردیف | قبل      | بعد  | آزمون                                  |
| ---: | -------- | ---- | -------------------------------------- |
|  374 | اجرا نشد | موفق | register request                       |
|  375 | اجرا نشد | موفق | set fixture code 1                     |
|  376 | اجرا نشد | موفق | register temporary viewer              |
|  377 | اجرا نشد | موفق | pre-reset session                      |
|  378 | اجرا نشد | موفق | reset request with no code in response |
|  379 | اجرا نشد | موفق | set fixture code 2                     |
|  380 | اجرا نشد | موفق | mismatched confirmation                |
|  381 | اجرا نشد | موفق | submit mobile reset                    |
|  382 | اجرا نشد | موفق | personal panel                         |
|  383 | اجرا نشد | موفق | old session revoked                    |
|  384 | اجرا نشد | موفق | old password rejected                  |
|  385 | اجرا نشد | موفق | new password accepted                  |

## فایل‌های گزارش‌شده در آزمون قالب‌بندی

- `app/admin/assessment-center/[id]/costs/[costId]/edit/page.tsx`
- `app/admin/assessment-center/[id]/costs/new/page.tsx`
- `app/admin/assessment-center/contracts/[id]/edit/page.tsx`
- `app/admin/assessment-center/contracts/new/page.tsx`
- `docs/architecture-prompt.md`
- `docs/DECISIONS.md`
- `docs/demo-2026-11.md`
- `docs/design/dashboard.md`
- `docs/design/learning.md`
- `docs/guide/00-intro.md`
- `docs/guide/01-staff.md`
- `docs/guide/README.md`
- `docs/presentation-script.md`
- `docs/scenario.md`
- `lib/xlsx-read.ts`
- `modules/assessment-finance/contracts.ts`
- `modules/assessment-finance/costs.ts`
- `modules/assessment-finance/routes.ts`
- `modules/assessment-finance/rules.ts`
- `modules/assessment-finance/schema.ts`
- `modules/assessment-finance/ui/contract-form.tsx`
- `modules/assessment-finance/ui/cost-form.tsx`
- `modules/assessment-finance/ui/finance-section.tsx`
- `modules/assessment-finance/ui/finance-tables.tsx`
- `modules/data-import/banks.ts`
- `modules/data-import/competencies.ts`
- `modules/data-import/core.ts`
- `modules/data-import/finance.ts`
- `modules/data-import/index.ts`
- `modules/data-import/org.ts`
- `modules/data-import/people.ts`
- `modules/data-import/refs.ts`
- `modules/development-plans/rules.ts`
- `modules/development-plans/schema.ts`
- `modules/development-plans/service.ts`
- `modules/development-plans/sync.ts`
- `modules/development-plans/ui/development-needs.tsx`
- `README.md`
- `scripts/data-entry/dump-lists.mjs`
- `scripts/demo-2026-11.ts`
- `scripts/demo-2026-11/data.ts`
- `scripts/demo-2026-11/identity.ts`
- `scripts/demo-2026-11/remove.ts`
- `scripts/demo-2026-11/s1-org.ts`
- `scripts/demo-2026-11/s2-centres.ts`
- `scripts/demo-2026-11/s3-learning.ts`
- `scripts/demo-2026-11/s3b-plan.ts`
- `scripts/demo-2026-11/s4-organizing.ts`
- `scripts/gap-course-test.ts`
- `scripts/guide/build-docx.cjs`
- `scripts/import-competencies.ts`
- `scripts/import-competency-models.ts`
- `scripts/import-data-entry.ts`
- `scripts/scenario.ts`
- `scripts/scenario/remove.ts`
- `scripts/scenario/s1-structure.ts`
- `scripts/scenario/s2-competency.ts`
- `scripts/scenario/s3-centre.ts`
- `scripts/scenario/s4-learning.ts`
- `scripts/scenario/s5-organizing.ts`
- `scripts/seed-data/competencies-am-chamran.ts`
- `scripts/test-assessment-finance.ts`
- `tests/integration/assessment-finance.test.ts`
- `tests/integration/entry-paths.test.ts`
- `tests/unit/assessment-finance.test.ts`
- `tests/unit/development-plans.test.ts`
- `tsconfig.json`
