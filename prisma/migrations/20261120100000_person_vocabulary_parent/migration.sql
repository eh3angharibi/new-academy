-- AlterTable
ALTER TABLE "person_vocabulary_items" ADD COLUMN     "parent_id" UUID;

-- CreateIndex
CREATE INDEX "person_vocabulary_items_parent_id_idx" ON "person_vocabulary_items"("parent_id");

-- AddForeignKey
ALTER TABLE "person_vocabulary_items" ADD CONSTRAINT "person_vocabulary_items_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
