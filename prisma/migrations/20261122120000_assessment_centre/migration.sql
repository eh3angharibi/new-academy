-- CreateTable
CREATE TABLE "assessors" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "mobile" TEXT,
    "is_external" BOOLEAN NOT NULL DEFAULT false,
    "organization" TEXT,
    "expertise" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "psych_approved_at" DATE,
    "user_id" UUID,
    "person_id" UUID,
    "notes" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_tools" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "name" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "format" TEXT NOT NULL DEFAULT 'individual',
    "difficulty" TEXT NOT NULL DEFAULT 'simple',
    "duration_minutes" INTEGER,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_tools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_tool_competencies" (
    "tool_id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,

    CONSTRAINT "assessment_tool_competencies_pkey" PRIMARY KEY ("tool_id","competency_id")
);

-- CreateTable
CREATE TABLE "assessment_centers" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "entry_path_id" UUID NOT NULL,
    "executor" TEXT,
    "venue" TEXT,
    "start_date" DATE,
    "end_date" DATE,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "cancel_reason" TEXT,
    "center_weight" INTEGER NOT NULL DEFAULT 60,
    "psychology_weight" INTEGER NOT NULL DEFAULT 40,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_centers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_center_assessors" (
    "center_id" UUID NOT NULL,
    "assessor_id" UUID NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'assessor',
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "assessment_center_assessors_pkey" PRIMARY KEY ("center_id","assessor_id")
);

-- CreateTable
CREATE TABLE "assessment_center_exercises" (
    "id" UUID NOT NULL,
    "center_id" UUID NOT NULL,
    "tool_id" UUID NOT NULL,
    "session_date" DATE,
    "note" TEXT,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "assessment_center_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_exercise_competencies" (
    "exercise_id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,

    CONSTRAINT "assessment_exercise_competencies_pkey" PRIMARY KEY ("exercise_id","competency_id")
);

-- CreateTable
CREATE TABLE "assessment_candidates" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "center_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "target_job_title_id" UUID NOT NULL,
    "target_unit_id" UUID,
    "nominating_unit_id" UUID,
    "nomination_letter_no" TEXT,
    "nomination_letter_date" DATE,
    "competency_model_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'nominated',
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_candidates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_candidate_assessors" (
    "candidate_id" UUID NOT NULL,
    "assessor_id" UUID NOT NULL,
    "has_conflict" BOOLEAN NOT NULL DEFAULT false,
    "conflict_note" TEXT,

    CONSTRAINT "assessment_candidate_assessors_pkey" PRIMARY KEY ("candidate_id","assessor_id")
);

-- CreateTable
CREATE TABLE "center_review_criteria" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "max_score" INTEGER NOT NULL DEFAULT 10,
    "respondents" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_review_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_reviews" (
    "id" UUID NOT NULL,
    "center_id" UUID NOT NULL,
    "respondent_type" TEXT NOT NULL,
    "assessor_id" UUID,
    "candidate_id" UUID,
    "respondent_name" TEXT,
    "reviewed_at" DATE NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_review_scores" (
    "review_id" UUID NOT NULL,
    "criterion_id" UUID NOT NULL,
    "score" INTEGER NOT NULL,

    CONSTRAINT "center_review_scores_pkey" PRIMARY KEY ("review_id","criterion_id")
);

-- CreateTable
CREATE TABLE "center_review_tool_issues" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "tool_id" UUID,
    "description" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "center_review_tool_issues_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assessors_legacy_id_key" ON "assessors"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessors_mobile_key" ON "assessors"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "assessors_user_id_key" ON "assessors"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessors_person_id_key" ON "assessors"("person_id");

-- CreateIndex
CREATE INDEX "assessors_is_active_last_name_idx" ON "assessors"("is_active", "last_name");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_tools_legacy_id_key" ON "assessment_tools"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_tools_name_key" ON "assessment_tools"("name");

-- CreateIndex
CREATE INDEX "assessment_tools_method_idx" ON "assessment_tools"("method");

-- CreateIndex
CREATE INDEX "assessment_tool_competencies_competency_id_idx" ON "assessment_tool_competencies"("competency_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_centers_legacy_id_key" ON "assessment_centers"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_centers_code_key" ON "assessment_centers"("code");

-- CreateIndex
CREATE INDEX "assessment_centers_status_start_date_idx" ON "assessment_centers"("status", "start_date");

-- CreateIndex
CREATE INDEX "assessment_centers_entry_path_id_idx" ON "assessment_centers"("entry_path_id");

-- CreateIndex
CREATE INDEX "assessment_center_assessors_assessor_id_idx" ON "assessment_center_assessors"("assessor_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_center_exercises_center_id_tool_id_key" ON "assessment_center_exercises"("center_id", "tool_id");

-- CreateIndex
CREATE INDEX "assessment_exercise_competencies_competency_id_idx" ON "assessment_exercise_competencies"("competency_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_candidates_legacy_id_key" ON "assessment_candidates"("legacy_id");

-- CreateIndex
CREATE INDEX "assessment_candidates_person_id_idx" ON "assessment_candidates"("person_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_candidates_center_id_person_id_key" ON "assessment_candidates"("center_id", "person_id");

-- CreateIndex
CREATE INDEX "assessment_candidate_assessors_assessor_id_idx" ON "assessment_candidate_assessors"("assessor_id");

-- CreateIndex
CREATE UNIQUE INDEX "center_review_criteria_title_key" ON "center_review_criteria"("title");

-- CreateIndex
CREATE INDEX "center_reviews_center_id_idx" ON "center_reviews"("center_id");

-- CreateIndex
CREATE INDEX "center_review_scores_criterion_id_idx" ON "center_review_scores"("criterion_id");

-- CreateIndex
CREATE INDEX "center_review_tool_issues_review_id_idx" ON "center_review_tool_issues"("review_id");

-- CreateIndex
CREATE INDEX "center_review_tool_issues_tool_id_idx" ON "center_review_tool_issues"("tool_id");

-- AddForeignKey
ALTER TABLE "assessors" ADD CONSTRAINT "assessors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessors" ADD CONSTRAINT "assessors_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_tool_competencies" ADD CONSTRAINT "assessment_tool_competencies_tool_id_fkey" FOREIGN KEY ("tool_id") REFERENCES "assessment_tools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_tool_competencies" ADD CONSTRAINT "assessment_tool_competencies_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_centers" ADD CONSTRAINT "assessment_centers_entry_path_id_fkey" FOREIGN KEY ("entry_path_id") REFERENCES "assignment_entry_paths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_center_assessors" ADD CONSTRAINT "assessment_center_assessors_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "assessment_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_center_assessors" ADD CONSTRAINT "assessment_center_assessors_assessor_id_fkey" FOREIGN KEY ("assessor_id") REFERENCES "assessors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_center_exercises" ADD CONSTRAINT "assessment_center_exercises_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "assessment_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_center_exercises" ADD CONSTRAINT "assessment_center_exercises_tool_id_fkey" FOREIGN KEY ("tool_id") REFERENCES "assessment_tools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_exercise_competencies" ADD CONSTRAINT "assessment_exercise_competencies_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "assessment_center_exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_exercise_competencies" ADD CONSTRAINT "assessment_exercise_competencies_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "assessment_centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_target_job_title_id_fkey" FOREIGN KEY ("target_job_title_id") REFERENCES "job_titles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_target_unit_id_fkey" FOREIGN KEY ("target_unit_id") REFERENCES "org_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_nominating_unit_id_fkey" FOREIGN KEY ("nominating_unit_id") REFERENCES "org_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_competency_model_id_fkey" FOREIGN KEY ("competency_model_id") REFERENCES "competency_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidate_assessors" ADD CONSTRAINT "assessment_candidate_assessors_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_candidate_assessors" ADD CONSTRAINT "assessment_candidate_assessors_assessor_id_fkey" FOREIGN KEY ("assessor_id") REFERENCES "assessors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_reviews" ADD CONSTRAINT "center_reviews_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "assessment_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_reviews" ADD CONSTRAINT "center_reviews_assessor_id_fkey" FOREIGN KEY ("assessor_id") REFERENCES "assessors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_reviews" ADD CONSTRAINT "center_reviews_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_review_scores" ADD CONSTRAINT "center_review_scores_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "center_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_review_scores" ADD CONSTRAINT "center_review_scores_criterion_id_fkey" FOREIGN KEY ("criterion_id") REFERENCES "center_review_criteria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_review_tool_issues" ADD CONSTRAINT "center_review_tool_issues_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "center_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_review_tool_issues" ADD CONSTRAINT "center_review_tool_issues_tool_id_fkey" FOREIGN KEY ("tool_id") REFERENCES "assessment_tools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Fixed code scales and ranges of the assessment-centre module (D-806..D-809).
ALTER TABLE "assessors"
  ADD CONSTRAINT "assessors_expertise_check" CHECK ("expertise" <@ ARRAY['general', 'specialized', 'organizational', 'psychological', 'org_context']);

ALTER TABLE "assessment_tools"
  ADD CONSTRAINT "assessment_tools_method_check" CHECK ("method" IN ('interview_structured', 'interview_semi', 'interview_open', 'questionnaire', 'test', 'case_study', 'in_basket', 'presentation', 'fact_finding', 'group_discussion', 'role_play', 'other')),
  ADD CONSTRAINT "assessment_tools_format_check" CHECK ("format" IN ('individual', 'interactive', 'group')),
  ADD CONSTRAINT "assessment_tools_difficulty_check" CHECK ("difficulty" IN ('simple', 'challenging')),
  ADD CONSTRAINT "assessment_tools_duration_check" CHECK ("duration_minutes" IS NULL OR "duration_minutes" BETWEEN 1 AND 1440);

ALTER TABLE "assessment_centers"
  ADD CONSTRAINT "assessment_centers_status_check" CHECK ("status" IN ('planned', 'running', 'integration', 'closed', 'cancelled')),
  ADD CONSTRAINT "assessment_centers_dates_check" CHECK ("end_date" IS NULL OR "start_date" IS NULL OR "end_date" >= "start_date"),
  ADD CONSTRAINT "assessment_centers_weights_check" CHECK ("center_weight" BETWEEN 0 AND 100 AND "psychology_weight" BETWEEN 0 AND 100 AND "center_weight" + "psychology_weight" = 100),
  ADD CONSTRAINT "assessment_centers_cancel_check" CHECK ("status" <> 'cancelled' OR "cancel_reason" IS NOT NULL);

ALTER TABLE "assessment_center_assessors"
  ADD CONSTRAINT "assessment_center_assessors_role_check" CHECK ("role" IN ('lead', 'assessor', 'psychologist', 'observer', 'role_player', 'coordinator'));

ALTER TABLE "assessment_candidates"
  ADD CONSTRAINT "assessment_candidates_status_check" CHECK ("status" IN ('nominated', 'invited', 'present', 'absent', 'withdrawn', 'assessed', 'finalized'));

ALTER TABLE "center_review_criteria"
  ADD CONSTRAINT "center_review_criteria_max_check" CHECK ("max_score" BETWEEN 1 AND 100),
  ADD CONSTRAINT "center_review_criteria_respondents_check" CHECK ("respondents" <@ ARRAY['observer', 'assessor', 'candidate']);

ALTER TABLE "center_reviews"
  ADD CONSTRAINT "center_reviews_respondent_check" CHECK (
    ("respondent_type" = 'observer' AND "respondent_name" IS NOT NULL)
    OR ("respondent_type" = 'assessor' AND "assessor_id" IS NOT NULL)
    OR ("respondent_type" = 'candidate' AND "candidate_id" IS NOT NULL)
  );

ALTER TABLE "center_review_scores"
  ADD CONSTRAINT "center_review_scores_score_check" CHECK ("score" >= 0);
