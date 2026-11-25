-- Stable record number for person profiles («ردیف»).
ALTER TABLE "person_profiles" ADD COLUMN "row_no" SERIAL NOT NULL;

-- Existing profiles are numbered in the order they were registered (oldest = 1).
UPDATE "person_profiles" AS p
SET "row_no" = s.rn
FROM (SELECT "id", row_number() OVER (ORDER BY "created_at", "id") AS rn FROM "person_profiles") AS s
WHERE p."id" = s."id";

SELECT setval(
  pg_get_serial_sequence('"person_profiles"', 'row_no'),
  GREATEST((SELECT MAX("row_no") FROM "person_profiles"), 1),
  (SELECT COUNT(*) > 0 FROM "person_profiles")
);

-- CreateIndex
CREATE UNIQUE INDEX "person_profiles_row_no_key" ON "person_profiles"("row_no");
