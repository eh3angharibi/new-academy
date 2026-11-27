-- Personal panel (D-1701..D-1709): account ↔ person link, messages to the centre head, system feedback.
-- AlterTable
ALTER TABLE "person_profiles" ADD COLUMN     "user_id" UUID;

-- CreateTable
CREATE TABLE "center_messages" (
    "id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "person_id" UUID,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'received',
    "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "author_seen_at" TIMESTAMP(3),
    "closed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_message_posts" (
    "id" UUID NOT NULL,
    "message_id" UUID NOT NULL,
    "author_id" UUID,
    "from_staff" BOOLEAN NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "center_message_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_feedback" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "center_messages_author_id_last_activity_at_idx" ON "center_messages"("author_id", "last_activity_at");

-- CreateIndex
CREATE INDEX "center_messages_status_last_activity_at_idx" ON "center_messages"("status", "last_activity_at");

-- CreateIndex
CREATE INDEX "center_message_posts_message_id_created_at_idx" ON "center_message_posts"("message_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "system_feedback_user_id_key" ON "system_feedback"("user_id");

-- CreateIndex
CREATE INDEX "system_feedback_updated_at_idx" ON "system_feedback"("updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "person_profiles_user_id_key" ON "person_profiles"("user_id");

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_messages" ADD CONSTRAINT "center_messages_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_messages" ADD CONSTRAINT "center_messages_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_message_posts" ADD CONSTRAINT "center_message_posts_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "center_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_message_posts" ADD CONSTRAINT "center_message_posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_feedback" ADD CONSTRAINT "system_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Allowed values (also validated in the services).
ALTER TABLE "center_messages"
  ADD CONSTRAINT "center_messages_status_check" CHECK ("status" IN ('received', 'in_review', 'answered', 'closed'));
ALTER TABLE "system_feedback"
  ADD CONSTRAINT "system_feedback_rating_check" CHECK ("rating" BETWEEN 1 AND 5);

-- D-1702: the system «مشاهده‌گر» role gets every section of the personal panel (it only had viewer.panel).
UPDATE "roles"
  SET "permission_keys" = ARRAY(
    SELECT DISTINCT k FROM unnest("permission_keys" || ARRAY[
      'viewer.panel', 'viewer.report_card', 'viewer.learning', 'viewer.organizing', 'viewer.contact', 'viewer.feedback'
    ]::text[]) AS k ORDER BY k
  ),
  "updated_at" = CURRENT_TIMESTAMP
  WHERE "slug" = 'viewer';
