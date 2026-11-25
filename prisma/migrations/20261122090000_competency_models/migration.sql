-- CreateTable
CREATE TABLE "competency_models" (
    "id" UUID NOT NULL,
    "lineage_id" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "family_id" UUID,
    "levels" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "entry_path_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "approved_at" DATE,
    "approval_ref" TEXT,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "competency_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competency_model_items" (
    "id" UUID NOT NULL,
    "model_id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,
    "expected_score" INTEGER,
    "weight" INTEGER NOT NULL DEFAULT 1,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "competency_model_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "competency_models_status_family_id_idx" ON "competency_models"("status", "family_id");

-- CreateIndex
CREATE INDEX "competency_models_entry_path_id_idx" ON "competency_models"("entry_path_id");

-- CreateIndex
CREATE UNIQUE INDEX "competency_models_lineage_id_version_key" ON "competency_models"("lineage_id", "version");

-- CreateIndex
CREATE INDEX "competency_model_items_competency_id_idx" ON "competency_model_items"("competency_id");

-- CreateIndex
CREATE UNIQUE INDEX "competency_model_items_model_id_competency_id_key" ON "competency_model_items"("model_id", "competency_id");

-- AddForeignKey
ALTER TABLE "competency_models" ADD CONSTRAINT "competency_models_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competency_models" ADD CONSTRAINT "competency_models_entry_path_id_fkey" FOREIGN KEY ("entry_path_id") REFERENCES "assignment_entry_paths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competency_model_items" ADD CONSTRAINT "competency_model_items_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "competency_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competency_model_items" ADD CONSTRAINT "competency_model_items_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- D-804: status scale, levels 1..4, expected scores and weights in range.
ALTER TABLE "competency_models"
  ADD CONSTRAINT "competency_models_status_check" CHECK ("status" IN ('draft', 'approved', 'archived')),
  ADD CONSTRAINT "competency_models_levels_check" CHECK ("levels" <@ ARRAY[1, 2, 3, 4]),
  ADD CONSTRAINT "competency_models_version_check" CHECK ("version" >= 1);

ALTER TABLE "competency_model_items"
  ADD CONSTRAINT "competency_model_items_expected_score_check" CHECK ("expected_score" IS NULL OR "expected_score" BETWEEN 0 AND 100),
  ADD CONSTRAINT "competency_model_items_weight_check" CHECK ("weight" BETWEEN 1 AND 10);
