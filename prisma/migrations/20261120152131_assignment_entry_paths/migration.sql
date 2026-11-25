-- CreateTable
CREATE TABLE "dynamic_field_definitions" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "module_key" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "field_type" TEXT NOT NULL,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "form_sort_order" INTEGER NOT NULL DEFAULT 0,
    "table_sort_order" INTEGER NOT NULL DEFAULT 0,
    "options" JSONB NOT NULL DEFAULT '[]',
    "person_vocabulary_kind" TEXT,
    "visible_for_roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "editable_for_roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "version" INTEGER NOT NULL DEFAULT 1,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dynamic_field_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dynamic_field_definition_versions" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "field_id" UUID,
    "version" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "actor_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dynamic_field_definition_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_entry_paths" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assignment_entry_paths_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dynamic_field_definitions_legacy_id_key" ON "dynamic_field_definitions"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "dynamic_field_definitions_module_key_name_key_key" ON "dynamic_field_definitions"("module_key", "name_key");

-- CreateIndex
CREATE UNIQUE INDEX "dynamic_field_definition_versions_legacy_id_key" ON "dynamic_field_definition_versions"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "dynamic_field_definition_versions_field_id_version_key" ON "dynamic_field_definition_versions"("field_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_entry_paths_legacy_id_key" ON "assignment_entry_paths"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_entry_paths_name_key" ON "assignment_entry_paths"("name");

-- CreateIndex
CREATE INDEX "assignment_entry_paths_is_active_sort_order_idx" ON "assignment_entry_paths"("is_active", "sort_order");

-- AddForeignKey
ALTER TABLE "dynamic_field_definition_versions" ADD CONSTRAINT "dynamic_field_definition_versions_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "dynamic_field_definitions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dynamic_field_definition_versions" ADD CONSTRAINT "dynamic_field_definition_versions_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
