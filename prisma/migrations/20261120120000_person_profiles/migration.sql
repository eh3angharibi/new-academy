-- CreateTable
CREATE TABLE "person_profiles" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "mobile" TEXT,
    "national_id" TEXT,
    "age" INTEGER,
    "gender_id" UUID,
    "marital_status_id" UUID,
    "contract_type_id" UUID,
    "education_level_id" UUID,
    "field_of_study_id" UUID,
    "university_id" UUID,
    "university_type_id" UUID,
    "recruitment_method_id" UUID,
    "province_id" UUID,
    "county_id" UUID,
    "tenure_note" TEXT,
    "employment_status" TEXT NOT NULL DEFAULT 'employed',
    "photo_id" UUID,
    "resume_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "person_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "person_profiles_legacy_id_key" ON "person_profiles"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "person_profiles_national_id_key" ON "person_profiles"("national_id");

-- CreateIndex
CREATE INDEX "person_profiles_last_name_first_name_idx" ON "person_profiles"("last_name", "first_name");

-- CreateIndex
CREATE INDEX "person_profiles_is_active_employment_status_idx" ON "person_profiles"("is_active", "employment_status");

-- CreateIndex
CREATE INDEX "person_profiles_gender_id_idx" ON "person_profiles"("gender_id");

-- CreateIndex
CREATE INDEX "person_profiles_marital_status_id_idx" ON "person_profiles"("marital_status_id");

-- CreateIndex
CREATE INDEX "person_profiles_contract_type_id_idx" ON "person_profiles"("contract_type_id");

-- CreateIndex
CREATE INDEX "person_profiles_education_level_id_idx" ON "person_profiles"("education_level_id");

-- CreateIndex
CREATE INDEX "person_profiles_field_of_study_id_idx" ON "person_profiles"("field_of_study_id");

-- CreateIndex
CREATE INDEX "person_profiles_university_id_idx" ON "person_profiles"("university_id");

-- CreateIndex
CREATE INDEX "person_profiles_university_type_id_idx" ON "person_profiles"("university_type_id");

-- CreateIndex
CREATE INDEX "person_profiles_recruitment_method_id_idx" ON "person_profiles"("recruitment_method_id");

-- CreateIndex
CREATE INDEX "person_profiles_province_id_idx" ON "person_profiles"("province_id");

-- CreateIndex
CREATE INDEX "person_profiles_county_id_idx" ON "person_profiles"("county_id");

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_gender_id_fkey" FOREIGN KEY ("gender_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_marital_status_id_fkey" FOREIGN KEY ("marital_status_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_contract_type_id_fkey" FOREIGN KEY ("contract_type_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_field_of_study_id_fkey" FOREIGN KEY ("field_of_study_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_university_type_id_fkey" FOREIGN KEY ("university_type_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_recruitment_method_id_fkey" FOREIGN KEY ("recruitment_method_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_county_id_fkey" FOREIGN KEY ("county_id") REFERENCES "person_vocabulary_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "upload_artifacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "person_profiles" ADD CONSTRAINT "person_profiles_resume_id_fkey" FOREIGN KEY ("resume_id") REFERENCES "upload_artifacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
