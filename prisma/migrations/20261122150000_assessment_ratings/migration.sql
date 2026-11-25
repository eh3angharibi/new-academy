-- AlterTable
ALTER TABLE "assessment_candidates" ADD COLUMN     "center_expert_opinion" TEXT,
ADD COLUMN     "center_score" DECIMAL(5,2),
ADD COLUMN     "developability_score" INTEGER,
ADD COLUMN     "development_areas" TEXT,
ADD COLUMN     "final_score" DECIMAL(5,2),
ADD COLUMN     "finalized_at" TIMESTAMP(3),
ADD COLUMN     "finalized_by_id" UUID,
ADD COLUMN     "gate_passed" BOOLEAN,
ADD COLUMN     "growth_center_opinion" TEXT,
ADD COLUMN     "psychology_score" DECIMAL(5,2),
ADD COLUMN     "recommendation" TEXT,
ADD COLUMN     "strengths" TEXT;

-- CreateTable
CREATE TABLE "assessment_ratings" (
    "id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "assessor_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,
    "score" INTEGER,
    "passed" BOOLEAN,
    "evidence" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_ratings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_profile_items" (
    "candidate_id" UUID NOT NULL,
    "competency_id" UUID NOT NULL,
    "consensus_score" INTEGER,
    "passed" BOOLEAN,
    "expected_score" INTEGER,
    "note" TEXT,

    CONSTRAINT "assessment_profile_items_pkey" PRIMARY KEY ("candidate_id","competency_id")
);

-- CreateIndex
CREATE INDEX "assessment_ratings_assessor_id_idx" ON "assessment_ratings"("assessor_id");

-- CreateIndex
CREATE INDEX "assessment_ratings_exercise_id_idx" ON "assessment_ratings"("exercise_id");

-- CreateIndex
CREATE INDEX "assessment_ratings_competency_id_idx" ON "assessment_ratings"("competency_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_ratings_candidate_id_assessor_id_exercise_id_com_key" ON "assessment_ratings"("candidate_id", "assessor_id", "exercise_id", "competency_id");

-- CreateIndex
CREATE INDEX "assessment_profile_items_competency_id_idx" ON "assessment_profile_items"("competency_id");

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_finalized_by_id_fkey" FOREIGN KEY ("finalized_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_ratings" ADD CONSTRAINT "assessment_ratings_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_ratings" ADD CONSTRAINT "assessment_ratings_assessor_id_fkey" FOREIGN KEY ("assessor_id") REFERENCES "assessors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_ratings" ADD CONSTRAINT "assessment_ratings_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "assessment_center_exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_ratings" ADD CONSTRAINT "assessment_ratings_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_profile_items" ADD CONSTRAINT "assessment_profile_items_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_profile_items" ADD CONSTRAINT "assessment_profile_items_competency_id_fkey" FOREIGN KEY ("competency_id") REFERENCES "competencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- D-810, D-811: rating and result ranges.
ALTER TABLE "assessment_ratings"
  ADD CONSTRAINT "assessment_ratings_score_check" CHECK ("score" IS NULL OR "score" BETWEEN 0 AND 100),
  ADD CONSTRAINT "assessment_ratings_value_check" CHECK ("score" IS NOT NULL OR "passed" IS NOT NULL OR "evidence" IS NOT NULL);

ALTER TABLE "assessment_profile_items"
  ADD CONSTRAINT "assessment_profile_items_score_check" CHECK ("consensus_score" IS NULL OR "consensus_score" BETWEEN 0 AND 100);

ALTER TABLE "assessment_candidates"
  ADD CONSTRAINT "assessment_candidates_recommendation_check" CHECK ("recommendation" IS NULL OR "recommendation" IN ('appoint', 'conditional', 'develop', 'reject')),
  ADD CONSTRAINT "assessment_candidates_developability_check" CHECK ("developability_score" IS NULL OR "developability_score" BETWEEN 0 AND 100);
