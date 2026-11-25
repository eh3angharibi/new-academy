-- AlterTable
ALTER TABLE "learning_runs" ADD COLUMN     "cost" DECIMAL(16,0),
ADD COLUMN     "plan_item_id" UUID;

-- CreateTable
CREATE TABLE "learning_paths" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "family_id" UUID,
    "levels" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_paths_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_path_steps" (
    "path_id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "stage" INTEGER NOT NULL,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,

    CONSTRAINT "learning_path_steps_pkey" PRIMARY KEY ("path_id","course_id")
);

-- CreateTable
CREATE TABLE "learning_plans" (
    "id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "approved_at" DATE,
    "approval_ref" TEXT,
    "target_hours_per_person" DECIMAL(6,1) NOT NULL DEFAULT 40,
    "target_participation_percent" INTEGER NOT NULL DEFAULT 80,
    "budget" DECIMAL(16,0),
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_plan_targets" (
    "plan_id" UUID NOT NULL,
    "org_unit_id" UUID NOT NULL,
    "target_hours_per_person" DECIMAL(6,1) NOT NULL,
    "target_participation_percent" INTEGER NOT NULL,

    CONSTRAINT "learning_plan_targets_pkey" PRIMARY KEY ("plan_id","org_unit_id")
);

-- CreateTable
CREATE TABLE "learning_plan_items" (
    "id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "quarter" INTEGER,
    "planned_runs" INTEGER NOT NULL DEFAULT 1,
    "planned_participants" INTEGER NOT NULL,
    "planned_budget" DECIMAL(16,0),
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "origin" TEXT NOT NULL DEFAULT 'other',
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_plan_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "learning_paths_name_key" ON "learning_paths"("name");

-- CreateIndex
CREATE INDEX "learning_paths_family_id_idx" ON "learning_paths"("family_id");

-- CreateIndex
CREATE INDEX "learning_path_steps_course_id_idx" ON "learning_path_steps"("course_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_plans_year_key" ON "learning_plans"("year");

-- CreateIndex
CREATE INDEX "learning_plan_targets_org_unit_id_idx" ON "learning_plan_targets"("org_unit_id");

-- CreateIndex
CREATE INDEX "learning_plan_items_plan_id_quarter_idx" ON "learning_plan_items"("plan_id", "quarter");

-- CreateIndex
CREATE INDEX "learning_plan_items_course_id_idx" ON "learning_plan_items"("course_id");

-- CreateIndex
CREATE INDEX "learning_runs_plan_item_id_idx" ON "learning_runs"("plan_item_id");

-- AddForeignKey
ALTER TABLE "learning_runs" ADD CONSTRAINT "learning_runs_plan_item_id_fkey" FOREIGN KEY ("plan_item_id") REFERENCES "learning_plan_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_paths" ADD CONSTRAINT "learning_paths_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_path_steps" ADD CONSTRAINT "learning_path_steps_path_id_fkey" FOREIGN KEY ("path_id") REFERENCES "learning_paths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_path_steps" ADD CONSTRAINT "learning_path_steps_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_plan_targets" ADD CONSTRAINT "learning_plan_targets_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "learning_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_plan_targets" ADD CONSTRAINT "learning_plan_targets_org_unit_id_fkey" FOREIGN KEY ("org_unit_id") REFERENCES "org_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_plan_items" ADD CONSTRAINT "learning_plan_items_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "learning_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_plan_items" ADD CONSTRAINT "learning_plan_items_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;



-- Fixed scales and ranges (modules/learning-plans/kinds.ts, D-908..D-911).
ALTER TABLE "learning_runs"
  ADD CONSTRAINT "learning_runs_cost_check" CHECK ("cost" IS NULL OR "cost" >= 0);

ALTER TABLE "learning_path_steps"
  ADD CONSTRAINT "learning_path_steps_stage_check" CHECK ("stage" BETWEEN 1 AND 20);

ALTER TABLE "learning_plans"
  ADD CONSTRAINT "learning_plans_year_check" CHECK ("year" BETWEEN 1390 AND 1500),
  ADD CONSTRAINT "learning_plans_status_check" CHECK ("status" IN ('draft', 'approved', 'closed')),
  ADD CONSTRAINT "learning_plans_hours_check" CHECK ("target_hours_per_person" >= 0),
  ADD CONSTRAINT "learning_plans_participation_check" CHECK ("target_participation_percent" BETWEEN 0 AND 100),
  ADD CONSTRAINT "learning_plans_budget_check" CHECK ("budget" IS NULL OR "budget" >= 0);

ALTER TABLE "learning_plan_targets"
  ADD CONSTRAINT "learning_plan_targets_hours_check" CHECK ("target_hours_per_person" >= 0),
  ADD CONSTRAINT "learning_plan_targets_participation_check" CHECK ("target_participation_percent" BETWEEN 0 AND 100);

ALTER TABLE "learning_plan_items"
  ADD CONSTRAINT "learning_plan_items_quarter_check" CHECK ("quarter" IS NULL OR "quarter" BETWEEN 1 AND 4),
  ADD CONSTRAINT "learning_plan_items_runs_check" CHECK ("planned_runs" >= 1),
  ADD CONSTRAINT "learning_plan_items_people_check" CHECK ("planned_participants" >= 0),
  ADD CONSTRAINT "learning_plan_items_budget_check" CHECK ("planned_budget" IS NULL OR "planned_budget" >= 0),
  ADD CONSTRAINT "learning_plan_items_priority_check" CHECK ("priority" IN ('high', 'normal', 'low')),
  ADD CONSTRAINT "learning_plan_items_origin_check" CHECK ("origin" IN ('path', 'gap', 'mandatory', 'request', 'other'));

-- One row per course and quarter («طول سال» counts as its own quarter).
CREATE UNIQUE INDEX "learning_plan_items_plan_course_quarter" ON "learning_plan_items"("plan_id", "course_id", COALESCE("quarter", 0));
