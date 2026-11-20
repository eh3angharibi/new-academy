-- CreateTable
CREATE TABLE "person_vocabulary_items" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "person_vocabulary_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "person_vocabulary_items_legacy_id_key" ON "person_vocabulary_items"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "person_vocabulary_items_kind_name_key" ON "person_vocabulary_items"("kind", "name");

-- CreateIndex
CREATE INDEX "person_vocabulary_items_kind_is_active_sort_order_idx" ON "person_vocabulary_items"("kind", "is_active", "sort_order");
