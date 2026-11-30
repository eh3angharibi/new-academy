-- CreateTable
CREATE TABLE "shared_contents" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "summary" TEXT,
    "category" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "author" TEXT,
    "publisher" TEXT,
    "published_on" DATE,
    "issue_no" TEXT,
    "cover_id" UUID,
    "file_id" UUID,
    "external_url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "audience_all" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMP(3),
    "archived_at" TIMESTAMP(3),
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shared_contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shared_content_audiences" (
    "id" UUID NOT NULL,
    "content_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "org_unit_id" UUID,
    "family_id" UUID,
    "level" INTEGER,
    "person_id" UUID,
    "core_id" UUID,

    CONSTRAINT "shared_content_audiences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shared_content_accesses" (
    "id" UUID NOT NULL,
    "content_id" UUID NOT NULL,
    "user_id" UUID,
    "action" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shared_content_accesses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shared_contents_status_published_on_idx" ON "shared_contents"("status", "published_on");

-- CreateIndex
CREATE INDEX "shared_content_audiences_content_id_kind_idx" ON "shared_content_audiences"("content_id", "kind");

-- CreateIndex
CREATE INDEX "shared_content_audiences_person_id_idx" ON "shared_content_audiences"("person_id");

-- CreateIndex
CREATE INDEX "shared_content_audiences_core_id_idx" ON "shared_content_audiences"("core_id");

-- CreateIndex
CREATE INDEX "shared_content_accesses_content_id_action_idx" ON "shared_content_accesses"("content_id", "action");

-- CreateIndex
CREATE INDEX "shared_content_accesses_user_id_idx" ON "shared_content_accesses"("user_id");

-- AddForeignKey
ALTER TABLE "shared_contents" ADD CONSTRAINT "shared_contents_cover_id_fkey" FOREIGN KEY ("cover_id") REFERENCES "upload_artifacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_contents" ADD CONSTRAINT "shared_contents_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "upload_artifacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_contents" ADD CONSTRAINT "shared_contents_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_content_audiences" ADD CONSTRAINT "shared_content_audiences_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "shared_contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_content_audiences" ADD CONSTRAINT "shared_content_audiences_org_unit_id_fkey" FOREIGN KEY ("org_unit_id") REFERENCES "org_units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_content_audiences" ADD CONSTRAINT "shared_content_audiences_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "job_families"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_content_audiences" ADD CONSTRAINT "shared_content_audiences_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_content_audiences" ADD CONSTRAINT "shared_content_audiences_core_id_fkey" FOREIGN KEY ("core_id") REFERENCES "expert_cores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_content_accesses" ADD CONSTRAINT "shared_content_accesses_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "shared_contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_content_accesses" ADD CONSTRAINT "shared_content_accesses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Fixed scales and integrity of shared content (modules/shared-content/kinds.ts, D-1901..D-1905).
ALTER TABLE "shared_contents"
  ADD CONSTRAINT "shared_contents_kind_check" CHECK ("kind" IN ('magazine', 'journal', 'booklet', 'article', 'report', 'guide', 'other')),
  ADD CONSTRAINT "shared_contents_status_check" CHECK ("status" IN ('draft', 'published', 'archived')),
  ADD CONSTRAINT "shared_contents_archived_check" CHECK (("status" = 'archived') = ("archived_at" IS NOT NULL)),
  ADD CONSTRAINT "shared_contents_published_check" CHECK ("status" <> 'published' OR "published_at" IS NOT NULL);

-- Exactly the column of the audience kind is set.
ALTER TABLE "shared_content_audiences"
  ADD CONSTRAINT "shared_content_audiences_kind_check" CHECK (
    ("kind" = 'unit'   AND "org_unit_id" IS NOT NULL AND "family_id" IS NULL AND "level" IS NULL AND "person_id" IS NULL AND "core_id" IS NULL) OR
    ("kind" = 'family' AND "family_id" IS NOT NULL AND "org_unit_id" IS NULL AND "level" IS NULL AND "person_id" IS NULL AND "core_id" IS NULL) OR
    ("kind" = 'level'  AND "level" BETWEEN 1 AND 4 AND "org_unit_id" IS NULL AND "family_id" IS NULL AND "person_id" IS NULL AND "core_id" IS NULL) OR
    ("kind" = 'person' AND "person_id" IS NOT NULL AND "org_unit_id" IS NULL AND "family_id" IS NULL AND "level" IS NULL AND "core_id" IS NULL) OR
    ("kind" = 'core'   AND "core_id" IS NOT NULL AND "org_unit_id" IS NULL AND "family_id" IS NULL AND "level" IS NULL AND "person_id" IS NULL)
  );

ALTER TABLE "shared_content_accesses"
  ADD CONSTRAINT "shared_content_accesses_action_check" CHECK ("action" IN ('view', 'download'));

-- The new personal-panel section (D-1906): roles that already open the personal panel get it.
UPDATE "roles" SET "permission_keys" = array_append("permission_keys", 'viewer.content')
  WHERE 'viewer.panel' = ANY("permission_keys") AND NOT ('viewer.content' = ANY("permission_keys"));
