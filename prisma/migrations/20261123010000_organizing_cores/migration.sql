-- CreateTable
CREATE TABLE "expert_cores" (
    "id" UUID NOT NULL,
    "family_id" UUID NOT NULL,
    "level" INTEGER,
    "title" TEXT NOT NULL,
    "secretary" TEXT,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expert_cores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "core_memberships" (
    "id" UUID NOT NULL,
    "core_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "certificate_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'active',
    "joined_at" DATE NOT NULL,
    "ended_at" DATE,
    "end_reason" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "core_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "core_programs" (
    "id" UUID NOT NULL,
    "core_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "held_on" DATE NOT NULL,
    "hours" DECIMAL(5,1),
    "venue" TEXT,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "outcomes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "core_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "core_program_attendees" (
    "program_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'invited',

    CONSTRAINT "core_program_attendees_pkey" PRIMARY KEY ("program_id","person_id")
);

-- CreateTable
CREATE TABLE "core_proposals" (
    "id" UUID NOT NULL,
    "core_id" UUID NOT NULL,
    "program_id" UUID,
    "kind" TEXT NOT NULL DEFAULT 'proposal',
    "title" TEXT NOT NULL,
    "description" TEXT,
    "raised_on" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "decision_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "core_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "core_proposal_authors" (
    "proposal_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,

    CONSTRAINT "core_proposal_authors_pkey" PRIMARY KEY ("proposal_id","person_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "expert_cores_title_key" ON "expert_cores"("title");

-- CreateIndex
CREATE INDEX "expert_cores_family_id_idx" ON "expert_cores"("family_id");

-- CreateIndex
CREATE INDEX "core_memberships_core_id_status_idx" ON "core_memberships"("core_id", "status");

-- CreateIndex
CREATE INDEX "core_memberships_person_id_idx" ON "core_memberships"("person_id");

-- CreateIndex
CREATE INDEX "core_memberships_certificate_id_idx" ON "core_memberships"("certificate_id");

-- CreateIndex
CREATE INDEX "core_programs_core_id_held_on_idx" ON "core_programs"("core_id", "held_on");

-- CreateIndex
CREATE INDEX "core_program_attendees_person_id_idx" ON "core_program_attendees"("person_id");

-- CreateIndex
CREATE INDEX "core_proposals_core_id_status_idx" ON "core_proposals"("core_id", "status");

-- CreateIndex
CREATE INDEX "core_proposals_program_id_idx" ON "core_proposals"("program_id");

-- CreateIndex
CREATE INDEX "core_proposals_decision_id_idx" ON "core_proposals"("decision_id");

-- CreateIndex
CREATE INDEX "core_proposal_authors_person_id_idx" ON "core_proposal_authors"("person_id");

-- AddForeignKey
ALTER TABLE "expert_cores" ADD CONSTRAINT "expert_cores_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_memberships" ADD CONSTRAINT "core_memberships_core_id_fkey" FOREIGN KEY ("core_id") REFERENCES "expert_cores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_memberships" ADD CONSTRAINT "core_memberships_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_memberships" ADD CONSTRAINT "core_memberships_certificate_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES "professional_certificates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_programs" ADD CONSTRAINT "core_programs_core_id_fkey" FOREIGN KEY ("core_id") REFERENCES "expert_cores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_program_attendees" ADD CONSTRAINT "core_program_attendees_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "core_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_program_attendees" ADD CONSTRAINT "core_program_attendees_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_proposals" ADD CONSTRAINT "core_proposals_core_id_fkey" FOREIGN KEY ("core_id") REFERENCES "expert_cores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_proposals" ADD CONSTRAINT "core_proposals_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "core_programs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_proposals" ADD CONSTRAINT "core_proposals_decision_id_fkey" FOREIGN KEY ("decision_id") REFERENCES "governance_decisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_proposal_authors" ADD CONSTRAINT "core_proposal_authors_proposal_id_fkey" FOREIGN KEY ("proposal_id") REFERENCES "core_proposals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "core_proposal_authors" ADD CONSTRAINT "core_proposal_authors_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Fixed scales of cores (modules/cores/kinds.ts, D-1013..D-1015).
ALTER TABLE "expert_cores"
  ADD CONSTRAINT "expert_cores_level_check" CHECK ("level" IS NULL OR "level" BETWEEN 1 AND 3);

-- One core per family and level («همه‌ی سطوح» counts as its own level).
CREATE UNIQUE INDEX "expert_cores_family_level_key" ON "expert_cores"("family_id", COALESCE("level", 0));

ALTER TABLE "core_memberships"
  ADD CONSTRAINT "core_memberships_status_check" CHECK ("status" IN ('active', 'suspended', 'ended')),
  ADD CONSTRAINT "core_memberships_ended_check" CHECK (("status" = 'ended') = ("ended_at" IS NOT NULL));

-- One open membership per person and core.
CREATE UNIQUE INDEX "core_memberships_open_key" ON "core_memberships"("core_id", "person_id") WHERE "status" <> 'ended';

ALTER TABLE "core_programs"
  ADD CONSTRAINT "core_programs_kind_check" CHECK ("kind" IN ('meeting', 'workshop', 'experience', 'networking', 'visit', 'other')),
  ADD CONSTRAINT "core_programs_status_check" CHECK ("status" IN ('planned', 'held', 'cancelled')),
  ADD CONSTRAINT "core_programs_hours_check" CHECK ("hours" IS NULL OR "hours" >= 0);

ALTER TABLE "core_program_attendees"
  ADD CONSTRAINT "core_program_attendees_status_check" CHECK ("status" IN ('invited', 'present', 'absent', 'excused'));

ALTER TABLE "core_proposals"
  ADD CONSTRAINT "core_proposals_kind_check" CHECK ("kind" IN ('proposal', 'challenge', 'topic')),
  ADD CONSTRAINT "core_proposals_status_check" CHECK ("status" IN ('submitted', 'referred', 'approved', 'rejected')),
  ADD CONSTRAINT "core_proposals_approved_check" CHECK ("status" <> 'approved' OR "decision_id" IS NOT NULL);
