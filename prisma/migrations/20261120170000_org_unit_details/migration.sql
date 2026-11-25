-- AlterTable
ALTER TABLE "org_units" ADD COLUMN     "domain" TEXT,
ADD COLUMN     "industry" TEXT,
ADD COLUMN     "operating_model" TEXT,
ADD COLUMN     "province_id" UUID;

-- CreateIndex
CREATE INDEX "org_units_province_id_idx" ON "org_units"("province_id");

-- AddForeignKey
ALTER TABLE "org_units" ADD CONSTRAINT "org_units_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

