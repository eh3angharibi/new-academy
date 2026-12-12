-- CreateEnum
CREATE TYPE "behavior_tag_source" AS ENUM ('hr', 'assessment', 'learning', 'organizing');

-- CreateTable
CREATE TABLE "behavior_tags" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "behavior_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "person_behavior_tags" (
    "id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,
    "source" "behavior_tag_source" NOT NULL,
    "recorded_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "person_behavior_tags_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "behavior_tags_name_key_key" ON "behavior_tags"("name_key");

-- CreateIndex
CREATE INDEX "person_behavior_tags_tag_id_idx" ON "person_behavior_tags"("tag_id");

-- CreateIndex
CREATE INDEX "person_behavior_tags_recorded_by_id_idx" ON "person_behavior_tags"("recorded_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "person_behavior_tags_person_id_tag_id_source_key" ON "person_behavior_tags"("person_id", "tag_id", "source");

-- AddForeignKey
ALTER TABLE "person_behavior_tags" ADD CONSTRAINT "person_behavior_tags_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_behavior_tags" ADD CONSTRAINT "person_behavior_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "behavior_tags"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_behavior_tags" ADD CONSTRAINT "person_behavior_tags_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
