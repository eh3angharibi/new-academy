-- CreateTable
CREATE TABLE "person_events" (
    "id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "occurred_at" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT,
    "ref_type" TEXT,
    "ref_id" UUID,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "actor_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "person_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "person_events_person_id_occurred_at_idx" ON "person_events"("person_id", "occurred_at");

-- CreateIndex
CREATE INDEX "person_events_ref_type_ref_id_idx" ON "person_events"("ref_type", "ref_id");

-- AddForeignKey
ALTER TABLE "person_events" ADD CONSTRAINT "person_events_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_events" ADD CONSTRAINT "person_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- D-812: fixed event kinds (modules/person-events/kinds.ts).
ALTER TABLE "person_events"
  ADD CONSTRAINT "person_events_kind_check" CHECK ("kind" IN (
    'assignment_started', 'assignment_ended', 'center_nominated', 'center_status', 'result_finalized', 'result_reopened'
  ));

-- Backfill the history that existed before the timeline: seats, nominations and finalized results.
INSERT INTO "person_events" ("id", "person_id", "kind", "occurred_at", "title", "ref_type", "ref_id")
SELECT gen_random_uuid(), a."person_id", 'assignment_started', a."effective_from",
       'انتصاب در سمت «' || t."name" || '» — ' || u."name",
       'assignment', a."id"
FROM "person_job_assignments" a
JOIN "work_posts" p ON p."id" = a."work_post_id"
JOIN "job_titles" t ON t."id" = p."job_title_id"
JOIN "org_units" u ON u."id" = p."org_unit_id";

INSERT INTO "person_events" ("id", "person_id", "kind", "occurred_at", "title", "ref_type", "ref_id")
SELECT gen_random_uuid(), a."person_id", 'assignment_ended', a."effective_to",
       'پایان تصدی سمت «' || t."name" || '» — ' || u."name",
       'assignment', a."id"
FROM "person_job_assignments" a
JOIN "work_posts" p ON p."id" = a."work_post_id"
JOIN "job_titles" t ON t."id" = p."job_title_id"
JOIN "org_units" u ON u."id" = p."org_unit_id"
WHERE a."effective_to" IS NOT NULL AND a."effective_to" <= CURRENT_DATE;

INSERT INTO "person_events" ("id", "person_id", "kind", "occurred_at", "title", "ref_type", "ref_id")
SELECT gen_random_uuid(), c."person_id", 'center_nominated',
       COALESCE(c."nomination_letter_date", c."created_at"::date),
       'معرفی به کانون «' || ac."title" || '» برای سمت «' || t."name" || '»',
       'candidate', c."id"
FROM "assessment_candidates" c
JOIN "assessment_centers" ac ON ac."id" = c."center_id"
JOIN "job_titles" t ON t."id" = c."target_job_title_id";

INSERT INTO "person_events" ("id", "person_id", "kind", "occurred_at", "title", "ref_type", "ref_id", "confidential", "actor_id")
SELECT gen_random_uuid(), c."person_id", 'result_finalized', c."finalized_at"::date,
       'نتیجه‌ی کانون «' || ac."title" || '» نهایی شد',
       'candidate', c."id", true, c."finalized_by_id"
FROM "assessment_candidates" c
JOIN "assessment_centers" ac ON ac."id" = c."center_id"
WHERE c."finalized_at" IS NOT NULL;
