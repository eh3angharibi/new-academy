-- CreateTable
CREATE TABLE "governance_decisions" (
    "id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "family_id" UUID,
    "number" TEXT NOT NULL,
    "decided_at" DATE NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "governance_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_certificates" (
    "id" UUID NOT NULL,
    "number" TEXT,
    "person_id" UUID NOT NULL,
    "family_id" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "candidate_id" UUID,
    "decision_id" UUID,
    "override_reason" TEXT,
    "center_head_name" TEXT,
    "center_head_signed_at" DATE,
    "committee_chair_name" TEXT,
    "committee_chair_signed_at" DATE,
    "issued_at" DATE,
    "expires_at" DATE,
    "ended_at" DATE,
    "end_reason" TEXT,
    "previous_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "professional_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificate_events" (
    "id" UUID NOT NULL,
    "certificate_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "occurred_at" DATE NOT NULL,
    "decision_id" UUID,
    "detail" TEXT,
    "note" TEXT,
    "actor_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "certificate_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "governance_decisions_body_decided_at_idx" ON "governance_decisions"("body", "decided_at");

-- CreateIndex
CREATE INDEX "governance_decisions_family_id_idx" ON "governance_decisions"("family_id");

-- CreateIndex
CREATE UNIQUE INDEX "professional_certificates_number_key" ON "professional_certificates"("number");

-- CreateIndex
CREATE UNIQUE INDEX "professional_certificates_previous_id_key" ON "professional_certificates"("previous_id");

-- CreateIndex
CREATE INDEX "professional_certificates_person_id_idx" ON "professional_certificates"("person_id");

-- CreateIndex
CREATE INDEX "professional_certificates_family_id_level_status_idx" ON "professional_certificates"("family_id", "level", "status");

-- CreateIndex
CREATE INDEX "professional_certificates_status_expires_at_idx" ON "professional_certificates"("status", "expires_at");

-- CreateIndex
CREATE INDEX "professional_certificates_candidate_id_idx" ON "professional_certificates"("candidate_id");

-- CreateIndex
CREATE INDEX "professional_certificates_decision_id_idx" ON "professional_certificates"("decision_id");

-- CreateIndex
CREATE INDEX "certificate_events_certificate_id_occurred_at_idx" ON "certificate_events"("certificate_id", "occurred_at");

-- CreateIndex
CREATE INDEX "certificate_events_decision_id_idx" ON "certificate_events"("decision_id");

-- AddForeignKey
ALTER TABLE "governance_decisions" ADD CONSTRAINT "governance_decisions_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_certificates" ADD CONSTRAINT "professional_certificates_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_certificates" ADD CONSTRAINT "professional_certificates_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_certificates" ADD CONSTRAINT "professional_certificates_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_certificates" ADD CONSTRAINT "professional_certificates_decision_id_fkey" FOREIGN KEY ("decision_id") REFERENCES "governance_decisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_certificates" ADD CONSTRAINT "professional_certificates_previous_id_fkey" FOREIGN KEY ("previous_id") REFERENCES "professional_certificates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_events" ADD CONSTRAINT "certificate_events_certificate_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES "professional_certificates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_events" ADD CONSTRAINT "certificate_events_decision_id_fkey" FOREIGN KEY ("decision_id") REFERENCES "governance_decisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_events" ADD CONSTRAINT "certificate_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
