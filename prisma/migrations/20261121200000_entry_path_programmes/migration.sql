-- AlterTable
ALTER TABLE "assignment_entry_paths" ADD COLUMN     "code" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "end_date" DATE,
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'talent',
ADD COLUMN     "levels" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "start_date" DATE,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'running';

-- CreateTable
CREATE TABLE "entry_path_job_families" (
    "entry_path_id" UUID NOT NULL,
    "job_family_id" UUID NOT NULL,

    CONSTRAINT "entry_path_job_families_pkey" PRIMARY KEY ("entry_path_id","job_family_id")
);

-- CreateTable
CREATE TABLE "entry_path_legacy_keys" (
    "legacy_id" TEXT NOT NULL,
    "legacy_name" TEXT NOT NULL,
    "entry_path_id" UUID NOT NULL,
    "job_family_id" UUID,

    CONSTRAINT "entry_path_legacy_keys_pkey" PRIMARY KEY ("legacy_id")
);

-- CreateIndex
CREATE INDEX "entry_path_job_families_job_family_id_idx" ON "entry_path_job_families"("job_family_id");

-- CreateIndex
CREATE INDEX "entry_path_legacy_keys_entry_path_id_idx" ON "entry_path_legacy_keys"("entry_path_id");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_entry_paths_code_key" ON "assignment_entry_paths"("code");

-- CreateIndex
CREATE INDEX "assignment_entry_paths_kind_idx" ON "assignment_entry_paths"("kind");

-- AddForeignKey
ALTER TABLE "entry_path_job_families" ADD CONSTRAINT "entry_path_job_families_entry_path_id_fkey" FOREIGN KEY ("entry_path_id") REFERENCES "assignment_entry_paths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_path_job_families" ADD CONSTRAINT "entry_path_job_families_job_family_id_fkey" FOREIGN KEY ("job_family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_path_legacy_keys" ADD CONSTRAINT "entry_path_legacy_keys_entry_path_id_fkey" FOREIGN KEY ("entry_path_id") REFERENCES "assignment_entry_paths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_path_legacy_keys" ADD CONSTRAINT "entry_path_legacy_keys_job_family_id_fkey" FOREIGN KEY ("job_family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Existing rows got «talent» only to satisfy NOT NULL; new rows must state their kind.
ALTER TABLE "assignment_entry_paths" ALTER COLUMN "kind" DROP DEFAULT;

ALTER TABLE "assignment_entry_paths"
  ADD CONSTRAINT "assignment_entry_paths_kind_check" CHECK ("kind" IN ('talent', 'appointment', 'development')),
  ADD CONSTRAINT "assignment_entry_paths_status_check" CHECK ("status" IN ('planned', 'running', 'closed')),
  ADD CONSTRAINT "assignment_entry_paths_dates_check" CHECK ("end_date" IS NULL OR "start_date" IS NULL OR "end_date" >= "start_date");
