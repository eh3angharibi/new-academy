-- CreateTable
CREATE TABLE "org_units" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "parent_id" UUID,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "short_name" TEXT,
    "code" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "org_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_families" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_families_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_titles" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "name" TEXT NOT NULL,
    "family_id" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "description" TEXT,
    "requirements" TEXT,
    "min_experience_years" INTEGER,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_titles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_posts" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "org_unit_id" UUID NOT NULL,
    "job_title_id" UUID NOT NULL,
    "code" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "is_target" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "org_units_legacy_id_key" ON "org_units"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "org_units_code_key" ON "org_units"("code");

-- CreateIndex
CREATE INDEX "org_units_parent_id_sort_order_idx" ON "org_units"("parent_id", "sort_order");

-- CreateIndex
CREATE INDEX "org_units_kind_idx" ON "org_units"("kind");

-- CreateIndex
CREATE UNIQUE INDEX "org_units_parent_id_name_key" ON "org_units"("parent_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "job_families_legacy_id_key" ON "job_families"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_families_name_key" ON "job_families"("name");

-- CreateIndex
CREATE UNIQUE INDEX "job_titles_legacy_id_key" ON "job_titles"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_titles_name_key" ON "job_titles"("name");

-- CreateIndex
CREATE INDEX "job_titles_family_id_level_idx" ON "job_titles"("family_id", "level");

-- CreateIndex
CREATE UNIQUE INDEX "work_posts_legacy_id_key" ON "work_posts"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "work_posts_code_key" ON "work_posts"("code");

-- CreateIndex
CREATE INDEX "work_posts_job_title_id_idx" ON "work_posts"("job_title_id");

-- CreateIndex
CREATE UNIQUE INDEX "work_posts_org_unit_id_job_title_id_key" ON "work_posts"("org_unit_id", "job_title_id");

-- AddForeignKey
ALTER TABLE "org_units" ADD CONSTRAINT "org_units_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "org_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_titles" ADD CONSTRAINT "job_titles_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "job_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_posts" ADD CONSTRAINT "work_posts_org_unit_id_fkey" FOREIGN KEY ("org_unit_id") REFERENCES "org_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_posts" ADD CONSTRAINT "work_posts_job_title_id_fkey" FOREIGN KEY ("job_title_id") REFERENCES "job_titles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
