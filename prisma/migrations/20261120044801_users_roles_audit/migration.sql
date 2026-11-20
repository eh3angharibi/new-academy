-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_super" BOOLEAN NOT NULL DEFAULT false,
    "permission_keys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "national_id" TEXT,
    "email" TEXT,
    "password_hash" TEXT,
    "role_slug" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "token_version" INTEGER NOT NULL DEFAULT 0,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otps" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "phone" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "kind" INTEGER NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_change_logs" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "resource_id" TEXT,
    "summary" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_change_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_audit_logs" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "actor_id" UUID,
    "actor_role" TEXT,
    "report_key" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "route" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_artifacts" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "file_id" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploaded_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "upload_artifacts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_legacy_id_key" ON "roles"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_slug_key" ON "roles"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "users_legacy_id_key" ON "users"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_mobile_key" ON "users"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "users_national_id_key" ON "users"("national_id");

-- CreateIndex
CREATE INDEX "users_role_slug_idx" ON "users"("role_slug");

-- CreateIndex
CREATE UNIQUE INDEX "otps_legacy_id_key" ON "otps"("legacy_id");

-- CreateIndex
CREATE INDEX "otps_phone_kind_created_at_idx" ON "otps"("phone", "kind", "created_at");

-- CreateIndex
CREATE INDEX "otps_expires_at_idx" ON "otps"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "admin_change_logs_legacy_id_key" ON "admin_change_logs"("legacy_id");

-- CreateIndex
CREATE INDEX "admin_change_logs_resource_resource_id_idx" ON "admin_change_logs"("resource", "resource_id");

-- CreateIndex
CREATE INDEX "admin_change_logs_created_at_idx" ON "admin_change_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "report_audit_logs_legacy_id_key" ON "report_audit_logs"("legacy_id");

-- CreateIndex
CREATE INDEX "report_audit_logs_report_key_created_at_idx" ON "report_audit_logs"("report_key", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "upload_artifacts_legacy_id_key" ON "upload_artifacts"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "upload_artifacts_file_id_key" ON "upload_artifacts"("file_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_slug_fkey" FOREIGN KEY ("role_slug") REFERENCES "roles"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_change_logs" ADD CONSTRAINT "admin_change_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_audit_logs" ADD CONSTRAINT "report_audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_artifacts" ADD CONSTRAINT "upload_artifacts_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
