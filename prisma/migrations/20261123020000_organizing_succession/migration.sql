-- CreateTable
CREATE TABLE "succession_needs" (
    "id" UUID NOT NULL,
    "work_post_id" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "needed_by" DATE,
    "requesting_unit_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'open',
    "decision_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "succession_needs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "succession_candidates" (
    "id" UUID NOT NULL,
    "need_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "certificate_id" UUID,
    "source" TEXT NOT NULL DEFAULT 'system',
    "rank_score" DECIMAL(5,2),
    "rank_reasons" TEXT,
    "status" TEXT NOT NULL DEFAULT 'eligible',
    "introduced_at" DATE,
    "decided_at" DATE,
    "assignment_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "succession_candidates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "succession_needs_status_idx" ON "succession_needs"("status");

-- CreateIndex
CREATE INDEX "succession_needs_work_post_id_idx" ON "succession_needs"("work_post_id");

-- CreateIndex
CREATE INDEX "succession_candidates_person_id_idx" ON "succession_candidates"("person_id");

-- CreateIndex
CREATE INDEX "succession_candidates_certificate_id_idx" ON "succession_candidates"("certificate_id");

-- CreateIndex
CREATE UNIQUE INDEX "succession_candidates_need_id_person_id_key" ON "succession_candidates"("need_id", "person_id");

-- AddForeignKey
ALTER TABLE "succession_needs" ADD CONSTRAINT "succession_needs_work_post_id_fkey" FOREIGN KEY ("work_post_id") REFERENCES "work_posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "succession_needs" ADD CONSTRAINT "succession_needs_requesting_unit_id_fkey" FOREIGN KEY ("requesting_unit_id") REFERENCES "org_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "succession_needs" ADD CONSTRAINT "succession_needs_decision_id_fkey" FOREIGN KEY ("decision_id") REFERENCES "governance_decisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "succession_candidates" ADD CONSTRAINT "succession_candidates_need_id_fkey" FOREIGN KEY ("need_id") REFERENCES "succession_needs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "succession_candidates" ADD CONSTRAINT "succession_candidates_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "succession_candidates" ADD CONSTRAINT "succession_candidates_certificate_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES "professional_certificates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "succession_candidates" ADD CONSTRAINT "succession_candidates_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "person_job_assignments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Fixed scales of succession (modules/succession/kinds.ts, D-1016, D-1017).
ALTER TABLE "succession_needs"
  ADD CONSTRAINT "succession_needs_reason_check" CHECK ("reason" IN ('vacancy', 'retirement', 'new_post', 'rotation', 'planned', 'other')),
  ADD CONSTRAINT "succession_needs_status_check" CHECK ("status" IN ('open', 'reviewing', 'decided', 'closed', 'cancelled'));

ALTER TABLE "succession_candidates"
  ADD CONSTRAINT "succession_candidates_source_check" CHECK ("source" IN ('system', 'manual')),
  ADD CONSTRAINT "succession_candidates_status_check" CHECK ("status" IN ('eligible', 'introduced', 'reviewing', 'selected', 'rejected', 'withdrawn')),
  ADD CONSTRAINT "succession_candidates_score_check" CHECK ("rank_score" IS NULL OR "rank_score" BETWEEN 0 AND 100);
