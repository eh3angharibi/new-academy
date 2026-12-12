-- AlterTable
ALTER TABLE "behavior_tags" ADD COLUMN     "category" TEXT,
ADD COLUMN     "color" TEXT NOT NULL DEFAULT '#0f766e';
