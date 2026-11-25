-- CreateTable
CREATE TABLE "rating_scales" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rating_scales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rating_scale_levels" (
    "id" UUID NOT NULL,
    "scale_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "min_score" INTEGER NOT NULL,

    CONSTRAINT "rating_scale_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competencies" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "category" TEXT NOT NULL,
    "scoring" TEXT NOT NULL DEFAULT 'scored',
    "scale_id" UUID,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "competencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competency_indicators" (
    "id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,
    "text" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "competency_indicators_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rating_scales_name_key" ON "rating_scales"("name");

-- CreateIndex
CREATE UNIQUE INDEX "rating_scale_levels_scale_id_sort_order_key" ON "rating_scale_levels"("scale_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "rating_scale_levels_scale_id_min_score_key" ON "rating_scale_levels"("scale_id", "min_score");

-- CreateIndex
CREATE UNIQUE INDEX "competencies_legacy_id_key" ON "competencies"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "competencies_name_key" ON "competencies"("name");

-- CreateIndex
CREATE UNIQUE INDEX "competencies_code_key" ON "competencies"("code");

-- CreateIndex
CREATE INDEX "competencies_category_sort_order_idx" ON "competencies"("category", "sort_order");

-- CreateIndex
CREATE INDEX "competencies_scale_id_idx" ON "competencies"("scale_id");

-- CreateIndex
CREATE INDEX "competency_indicators_competency_id_sort_order_idx" ON "competency_indicators"("competency_id", "sort_order");

-- AddForeignKey
ALTER TABLE "rating_scale_levels" ADD CONSTRAINT "rating_scale_levels_scale_id_fkey" FOREIGN KEY ("scale_id") REFERENCES "rating_scales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competencies" ADD CONSTRAINT "competencies_scale_id_fkey" FOREIGN KEY ("scale_id") REFERENCES "rating_scales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competency_indicators" ADD CONSTRAINT "competency_indicators_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Fixed code scales (modules/competencies/categories.ts) and score bands (D-801, D-802).
ALTER TABLE "competencies"
  ADD CONSTRAINT "competencies_category_check" CHECK ("category" IN ('general', 'specialized', 'organizational', 'psychological', 'org_context')),
  ADD CONSTRAINT "competencies_scoring_check" CHECK ("scoring" IN ('scored', 'gate', 'descriptive'));

ALTER TABLE "rating_scale_levels"
  ADD CONSTRAINT "rating_scale_levels_min_score_check" CHECK ("min_score" BETWEEN 0 AND 100);
