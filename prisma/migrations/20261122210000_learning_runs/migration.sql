-- CreateTable
CREATE TABLE "learning_runs" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "course_id" UUID NOT NULL,
    "code" TEXT,
    "title" TEXT NOT NULL,
    "entry_path_id" UUID,
    "delivery" TEXT NOT NULL,
    "start_date" DATE,
    "end_date" DATE,
    "instructor" TEXT,
    "location" TEXT,
    "online_url" TEXT,
    "capacity" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "cancel_reason" TEXT,
    "note" TEXT,
    "criteria" JSONB NOT NULL,
    "finished_at" TIMESTAMP(3),
    "finished_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_sessions" (
    "id" UUID NOT NULL,
    "run_id" UUID NOT NULL,
    "session_date" DATE NOT NULL,
    "start_time" TEXT,
    "hours" DECIMAL(4,1) NOT NULL,
    "topic" TEXT,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "learning_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_enrollments" (
    "id" UUID NOT NULL,
    "run_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'direct',
    "status" TEXT NOT NULL DEFAULT 'registered',
    "scores" JSONB NOT NULL DEFAULT '{}',
    "attendance_percent" DECIMAL(5,2),
    "achieved_percent" DECIMAL(5,2),
    "earned_hours" DECIMAL(6,1),
    "spotplayer_license" TEXT,
    "spotplayer_url" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_attendance" (
    "enrollment_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "status" TEXT NOT NULL,

    CONSTRAINT "learning_attendance_pkey" PRIMARY KEY ("enrollment_id","session_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "learning_runs_legacy_id_key" ON "learning_runs"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_runs_code_key" ON "learning_runs"("code");

-- CreateIndex
CREATE INDEX "learning_runs_status_start_date_idx" ON "learning_runs"("status", "start_date");

-- CreateIndex
CREATE INDEX "learning_runs_entry_path_id_idx" ON "learning_runs"("entry_path_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_runs_course_id_title_key" ON "learning_runs"("course_id", "title");

-- CreateIndex
CREATE UNIQUE INDEX "learning_sessions_run_id_sort_order_key" ON "learning_sessions"("run_id", "sort_order");

-- CreateIndex
CREATE INDEX "learning_enrollments_person_id_idx" ON "learning_enrollments"("person_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_enrollments_run_id_person_id_key" ON "learning_enrollments"("run_id", "person_id");

-- CreateIndex
CREATE INDEX "learning_attendance_session_id_idx" ON "learning_attendance"("session_id");

-- AddForeignKey
ALTER TABLE "learning_runs" ADD CONSTRAINT "learning_runs_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "learning_courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_runs" ADD CONSTRAINT "learning_runs_entry_path_id_fkey" FOREIGN KEY ("entry_path_id") REFERENCES "assignment_entry_paths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_runs" ADD CONSTRAINT "learning_runs_finished_by_id_fkey" FOREIGN KEY ("finished_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_sessions" ADD CONSTRAINT "learning_sessions_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "learning_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_enrollments" ADD CONSTRAINT "learning_enrollments_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "learning_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_enrollments" ADD CONSTRAINT "learning_enrollments_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_attendance" ADD CONSTRAINT "learning_attendance_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "learning_enrollments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_attendance" ADD CONSTRAINT "learning_attendance_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "learning_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;



-- Fixed code scales (modules/learning-runs/kinds.ts) and value ranges (D-904, D-905).
ALTER TABLE "learning_runs"
  ADD CONSTRAINT "learning_runs_status_check" CHECK ("status" IN ('planned', 'enrolling', 'running', 'finished', 'cancelled')),
  ADD CONSTRAINT "learning_runs_delivery_check" CHECK ("delivery" IN ('in_person', 'online', 'offline', 'blended')),
  ADD CONSTRAINT "learning_runs_capacity_check" CHECK ("capacity" IS NULL OR "capacity" > 0),
  ADD CONSTRAINT "learning_runs_dates_check" CHECK ("start_date" IS NULL OR "end_date" IS NULL OR "end_date" >= "start_date");

ALTER TABLE "learning_sessions"
  ADD CONSTRAINT "learning_sessions_hours_check" CHECK ("hours" > 0);

ALTER TABLE "learning_enrollments"
  ADD CONSTRAINT "learning_enrollments_status_check" CHECK ("status" IN ('registered', 'in_progress', 'passed', 'failed', 'withdrawn', 'absent')),
  ADD CONSTRAINT "learning_enrollments_source_check" CHECK ("source" IN ('direct', 'manager', 'gap')),
  ADD CONSTRAINT "learning_enrollments_attendance_check" CHECK ("attendance_percent" BETWEEN 0 AND 100),
  ADD CONSTRAINT "learning_enrollments_achieved_check" CHECK ("achieved_percent" BETWEEN 0 AND 100);

ALTER TABLE "learning_attendance"
  ADD CONSTRAINT "learning_attendance_status_check" CHECK ("status" IN ('present', 'late', 'absent', 'excused'));

-- Report-card events of learning (D-812 + D-907).
ALTER TABLE "person_events" DROP CONSTRAINT "person_events_kind_check";
ALTER TABLE "person_events"
  ADD CONSTRAINT "person_events_kind_check" CHECK ("kind" IN (
    'assignment_started', 'assignment_ended', 'center_nominated', 'center_status', 'result_finalized', 'result_reopened',
    'learning_enrolled', 'learning_completed'
  ));
