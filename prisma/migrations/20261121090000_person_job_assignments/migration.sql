-- CreateTable
CREATE TABLE "person_job_assignments" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "person_id" UUID NOT NULL,
    "work_post_id" UUID NOT NULL,
    "entry_path_id" UUID,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "center_approved" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "person_job_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "person_job_assignments_legacy_id_key" ON "person_job_assignments"("legacy_id");

-- CreateIndex
CREATE INDEX "person_job_assignments_person_id_effective_from_idx" ON "person_job_assignments"("person_id", "effective_from");

-- CreateIndex
CREATE INDEX "person_job_assignments_work_post_id_effective_to_idx" ON "person_job_assignments"("work_post_id", "effective_to");

-- CreateIndex
CREATE INDEX "person_job_assignments_entry_path_id_idx" ON "person_job_assignments"("entry_path_id");

-- AddForeignKey
ALTER TABLE "person_job_assignments" ADD CONSTRAINT "person_job_assignments_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_job_assignments" ADD CONSTRAINT "person_job_assignments_work_post_id_fkey" FOREIGN KEY ("work_post_id") REFERENCES "work_posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_job_assignments" ADD CONSTRAINT "person_job_assignments_entry_path_id_fkey" FOREIGN KEY ("entry_path_id") REFERENCES "assignment_entry_paths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- An assignment cannot end before it starts.
ALTER TABLE "person_job_assignments" ADD CONSTRAINT "person_job_assignments_dates_check" CHECK ("effective_to" IS NULL OR "effective_to" >= "effective_from");
