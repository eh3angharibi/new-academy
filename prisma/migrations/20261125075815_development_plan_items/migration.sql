-- CreateTable
CREATE TABLE "development_plan_items" (
    "id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,
    "course_id" UUID,
    "action_type" TEXT NOT NULL DEFAULT 'course',
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "gap" INTEGER NOT NULL,
    "expected_score" INTEGER NOT NULL,
    "consensus_score" INTEGER NOT NULL,
    "target_score" INTEGER,
    "weight" INTEGER NOT NULL,
    "rank" INTEGER NOT NULL,
    "enrollment_id" UUID,
    "note" TEXT,
    "decision_note" TEXT,
    "decided_at" TIMESTAMP(3),
    "decided_by_id" UUID,
    "done_at" TIMESTAMP(3),
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "development_plan_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "development_plan_items_person_id_status_idx" ON "development_plan_items"("person_id", "status");

-- CreateIndex
CREATE INDEX "development_plan_items_competency_id_idx" ON "development_plan_items"("competency_id");

-- CreateIndex
CREATE INDEX "development_plan_items_course_id_idx" ON "development_plan_items"("course_id");

-- CreateIndex
CREATE INDEX "development_plan_items_enrollment_id_idx" ON "development_plan_items"("enrollment_id");

-- CreateIndex
CREATE UNIQUE INDEX "development_plan_items_candidate_id_competency_id_course_id_key" ON "development_plan_items"("candidate_id", "competency_id", "course_id");

-- AddForeignKey
ALTER TABLE "development_plan_items" ADD CONSTRAINT "development_plan_items_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_plan_items" ADD CONSTRAINT "development_plan_items_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_plan_items" ADD CONSTRAINT "development_plan_items_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_plan_items" ADD CONSTRAINT "development_plan_items_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_plan_items" ADD CONSTRAINT "development_plan_items_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "learning_enrollments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_plan_items" ADD CONSTRAINT "development_plan_items_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_plan_items" ADD CONSTRAINT "development_plan_items_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- D-913..D-917: fixed code scales of IDP items (modules/development-plans/kinds.ts).
ALTER TABLE "development_plan_items"
  ADD CONSTRAINT "development_plan_items_action_type_check"
    CHECK ("action_type" IN ('course', 'coaching', 'mentoring', 'project', 'reading', 'other')),
  ADD CONSTRAINT "development_plan_items_status_check"
    CHECK ("status" IN ('proposed', 'approved', 'in_progress', 'done', 'rejected', 'cancelled')),
  ADD CONSTRAINT "development_plan_items_course_action_check"
    CHECK ("action_type" <> 'course' OR "course_id" IS NOT NULL),
  ADD CONSTRAINT "development_plan_items_gap_check" CHECK ("gap" > 0);

-- D-917: a course recommendation and every later IDP status change are their own timeline events.
ALTER TABLE "person_events" DROP CONSTRAINT "person_events_kind_check";
ALTER TABLE "person_events"
  ADD CONSTRAINT "person_events_kind_check" CHECK ("kind" IN (
    'assignment_started', 'assignment_ended', 'center_nominated', 'center_status', 'result_finalized', 'result_reopened',
    'detailed_report_attached',
    'learning_recommended', 'development_plan_status',
    'learning_enrolled', 'learning_completed',
    'certificate_issued', 'certificate_renewed', 'certificate_upgraded', 'certificate_downgraded', 'certificate_revoked'
  ));
