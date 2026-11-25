-- CreateTable
CREATE TABLE "learning_courses" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "title" TEXT NOT NULL,
    "code" TEXT,
    "learning_type" TEXT NOT NULL,
    "delivery" TEXT NOT NULL,
    "duration_hours" DECIMAL(6,1) NOT NULL,
    "provider" TEXT,
    "instructor" TEXT,
    "description" TEXT,
    "syllabus" TEXT,
    "pass_threshold" INTEGER NOT NULL DEFAULT 60,
    "levels" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "syllabus_file_id" UUID,
    "spotplayer_course_id" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_course_competencies" (
    "course_id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,
    "target_score" INTEGER,
    "weight" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "learning_course_competencies_pkey" PRIMARY KEY ("course_id","competency_id")
);

-- CreateTable
CREATE TABLE "learning_course_criteria" (
    "id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "weight" INTEGER NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "learning_course_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_course_families" (
    "course_id" UUID NOT NULL,
    "job_family_id" UUID NOT NULL,

    CONSTRAINT "learning_course_families_pkey" PRIMARY KEY ("course_id","job_family_id")
);

-- CreateTable
CREATE TABLE "learning_course_links" (
    "id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "learning_course_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "learning_courses_legacy_id_key" ON "learning_courses"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_courses_title_key" ON "learning_courses"("title");

-- CreateIndex
CREATE UNIQUE INDEX "learning_courses_code_key" ON "learning_courses"("code");

-- CreateIndex
CREATE INDEX "learning_courses_is_active_sort_order_idx" ON "learning_courses"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "learning_courses_syllabus_file_id_idx" ON "learning_courses"("syllabus_file_id");

-- CreateIndex
CREATE INDEX "learning_course_competencies_competency_id_idx" ON "learning_course_competencies"("competency_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_course_criteria_course_id_sort_order_key" ON "learning_course_criteria"("course_id", "sort_order");

-- CreateIndex
CREATE INDEX "learning_course_families_job_family_id_idx" ON "learning_course_families"("job_family_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_course_links_course_id_sort_order_key" ON "learning_course_links"("course_id", "sort_order");

-- AddForeignKey
ALTER TABLE "learning_courses" ADD CONSTRAINT "learning_courses_syllabus_file_id_fkey" FOREIGN KEY ("syllabus_file_id") REFERENCES "upload_artifacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_course_competencies" ADD CONSTRAINT "learning_course_competencies_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_course_competencies" ADD CONSTRAINT "learning_course_competencies_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_course_criteria" ADD CONSTRAINT "learning_course_criteria_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_course_families" ADD CONSTRAINT "learning_course_families_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_course_families" ADD CONSTRAINT "learning_course_families_job_family_id_fkey" FOREIGN KEY ("job_family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_course_links" ADD CONSTRAINT "learning_course_links_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Fixed code scales (modules/learning-courses/kinds.ts) and value ranges (D-901, D-902).
ALTER TABLE "learning_courses"
  ADD CONSTRAINT "learning_courses_learning_type_check" CHECK ("learning_type" IN ('formal', 'experiential', 'interactive', 'feedback')),
  ADD CONSTRAINT "learning_courses_delivery_check" CHECK ("delivery" IN ('in_person', 'online', 'offline', 'blended')),
  ADD CONSTRAINT "learning_courses_duration_hours_check" CHECK ("duration_hours" > 0),
  ADD CONSTRAINT "learning_courses_pass_threshold_check" CHECK ("pass_threshold" BETWEEN 0 AND 100);

ALTER TABLE "learning_course_competencies"
  ADD CONSTRAINT "learning_course_competencies_target_score_check" CHECK ("target_score" BETWEEN 0 AND 100),
  ADD CONSTRAINT "learning_course_competencies_weight_check" CHECK ("weight" BETWEEN 1 AND 10);

ALTER TABLE "learning_course_criteria"
  ADD CONSTRAINT "learning_course_criteria_weight_check" CHECK ("weight" BETWEEN 1 AND 100),
  ADD CONSTRAINT "learning_course_criteria_source_check" CHECK ("source" IN ('manual', 'attendance'));

-- At most one criterion per course is filled from attendance.
CREATE UNIQUE INDEX "learning_course_criteria_one_attendance" ON "learning_course_criteria"("course_id") WHERE "source" = 'attendance';
