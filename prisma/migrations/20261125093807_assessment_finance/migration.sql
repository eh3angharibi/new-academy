-- CreateTable
CREATE TABLE "assessment_contracts" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "start_date" DATE,
    "end_date" DATE,
    "total_amount" DECIMAL(16,0) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'IRR',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_contract_centers" (
    "contract_id" UUID NOT NULL,
    "center_id" UUID NOT NULL,
    "amount" DECIMAL(16,0) NOT NULL,
    "basis" TEXT,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "assessment_contract_centers_pkey" PRIMARY KEY ("contract_id","center_id")
);

-- CreateTable
CREATE TABLE "assessment_contract_files" (
    "contract_id" UUID NOT NULL,
    "upload_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "assessment_contract_files_pkey" PRIMARY KEY ("contract_id","upload_id")
);

-- CreateTable
CREATE TABLE "assessment_center_costs" (
    "id" UUID NOT NULL,
    "legacy_id" TEXT,
    "center_id" UUID NOT NULL,
    "contract_id" UUID,
    "kind" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" DECIMAL(16,0) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'IRR',
    "incurred_on" DATE,
    "candidate_id" UUID,
    "method" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "void_reason" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_center_costs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_cost_shares" (
    "cost_id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "amount" DECIMAL(16,0),

    CONSTRAINT "assessment_cost_shares_pkey" PRIMARY KEY ("cost_id","candidate_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assessment_contracts_legacy_id_key" ON "assessment_contracts"("legacy_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_contracts_number_key" ON "assessment_contracts"("number");

-- CreateIndex
CREATE INDEX "assessment_contracts_status_idx" ON "assessment_contracts"("status");

-- CreateIndex
CREATE INDEX "assessment_contract_centers_center_id_idx" ON "assessment_contract_centers"("center_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_contract_files_upload_id_key" ON "assessment_contract_files"("upload_id");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_center_costs_legacy_id_key" ON "assessment_center_costs"("legacy_id");

-- CreateIndex
CREATE INDEX "assessment_center_costs_center_id_idx" ON "assessment_center_costs"("center_id");

-- CreateIndex
CREATE INDEX "assessment_center_costs_contract_id_idx" ON "assessment_center_costs"("contract_id");

-- CreateIndex
CREATE INDEX "assessment_center_costs_candidate_id_idx" ON "assessment_center_costs"("candidate_id");

-- CreateIndex
CREATE INDEX "assessment_cost_shares_candidate_id_idx" ON "assessment_cost_shares"("candidate_id");

-- AddForeignKey
ALTER TABLE "assessment_contract_centers" ADD CONSTRAINT "assessment_contract_centers_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "assessment_contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_contract_centers" ADD CONSTRAINT "assessment_contract_centers_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "assessment_centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_contract_files" ADD CONSTRAINT "assessment_contract_files_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "assessment_contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_contract_files" ADD CONSTRAINT "assessment_contract_files_upload_id_fkey" FOREIGN KEY ("upload_id") REFERENCES "upload_artifacts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_center_costs" ADD CONSTRAINT "assessment_center_costs_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "assessment_centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_center_costs" ADD CONSTRAINT "assessment_center_costs_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "assessment_contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_center_costs" ADD CONSTRAINT "assessment_center_costs_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_cost_shares" ADD CONSTRAINT "assessment_cost_shares_cost_id_fkey" FOREIGN KEY ("cost_id") REFERENCES "assessment_center_costs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_cost_shares" ADD CONSTRAINT "assessment_cost_shares_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "assessment_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- D-1401..D-1406: fixed code scales and invariants (modules/assessment-finance/kinds.ts).
ALTER TABLE "assessment_contracts"
  ADD CONSTRAINT "assessment_contracts_currency_check" CHECK ("currency" IN ('IRR', 'USD', 'EUR')),
  ADD CONSTRAINT "assessment_contracts_status_check" CHECK ("status" IN ('draft', 'active', 'settled', 'terminated', 'cancelled')),
  ADD CONSTRAINT "assessment_contracts_amount_check" CHECK ("total_amount" >= 0),
  ADD CONSTRAINT "assessment_contracts_dates_check" CHECK ("end_date" IS NULL OR "start_date" IS NULL OR "end_date" >= "start_date");
ALTER TABLE "assessment_contract_centers"
  ADD CONSTRAINT "assessment_contract_centers_amount_check" CHECK ("amount" >= 0);
ALTER TABLE "assessment_center_costs"
  ADD CONSTRAINT "assessment_center_costs_kind_check" CHECK ("kind" IN ('direct', 'shared')),
  ADD CONSTRAINT "assessment_center_costs_category_check" CHECK ("category" IN ('assessment_test', 'assessor_fee', 'venue', 'execution', 'catering', 'materials', 'other')),
  ADD CONSTRAINT "assessment_center_costs_currency_check" CHECK ("currency" IN ('IRR', 'USD', 'EUR')),
  ADD CONSTRAINT "assessment_center_costs_status_check" CHECK ("status" IN ('active', 'void')),
  ADD CONSTRAINT "assessment_center_costs_amount_check" CHECK ("amount" >= 0),
  ADD CONSTRAINT "assessment_center_costs_shape_check" CHECK (
    ("kind" = 'direct' AND "candidate_id" IS NOT NULL AND "method" IS NULL)
    OR ("kind" = 'shared' AND "candidate_id" IS NULL AND "method" IN ('equal', 'manual'))
  ),
  ADD CONSTRAINT "assessment_center_costs_void_check" CHECK ("status" <> 'void' OR "void_reason" IS NOT NULL);
ALTER TABLE "assessment_cost_shares"
  ADD CONSTRAINT "assessment_cost_shares_amount_check" CHECK ("amount" IS NULL OR "amount" >= 0);
