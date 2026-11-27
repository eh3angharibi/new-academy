-- D-918: the gap threshold of a recommendation is set per course («حداقل گپ برای پیشنهاد»),
-- not in code. Existing courses keep the previous rule (20).
ALTER TABLE "learning_courses" ADD COLUMN "min_gap" INTEGER NOT NULL DEFAULT 20;
ALTER TABLE "learning_courses"
  ADD CONSTRAINT "learning_courses_min_gap_check" CHECK ("min_gap" BETWEEN 0 AND 100);

-- IDP items snapshot the threshold of their course when recommended (existing rows: the course's value).
ALTER TABLE "development_plan_items" ADD COLUMN "min_gap" INTEGER;
UPDATE "development_plan_items" i SET "min_gap" = COALESCE(c."min_gap", 20)
  FROM "learning_courses" c WHERE c."id" = i."course_id";
UPDATE "development_plan_items" SET "min_gap" = 20 WHERE "min_gap" IS NULL;
ALTER TABLE "development_plan_items" ALTER COLUMN "min_gap" SET NOT NULL;
