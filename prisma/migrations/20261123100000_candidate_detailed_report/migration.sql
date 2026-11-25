-- AlterTable
ALTER TABLE "assessment_candidates" ADD COLUMN     "detailed_report_at" TIMESTAMP(3),
ADD COLUMN     "detailed_report_file_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "assessment_candidates_detailed_report_file_id_key" ON "assessment_candidates"("detailed_report_file_id");

-- AddForeignKey
ALTER TABLE "assessment_candidates" ADD CONSTRAINT "assessment_candidates_detailed_report_file_id_fkey" FOREIGN KEY ("detailed_report_file_id") REFERENCES "upload_artifacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- D-818: uploading the detailed report is an event on the person's timeline.
ALTER TABLE "person_events" DROP CONSTRAINT "person_events_kind_check";
ALTER TABLE "person_events"
  ADD CONSTRAINT "person_events_kind_check" CHECK ("kind" IN (
    'assignment_started', 'assignment_ended', 'center_nominated', 'center_status', 'result_finalized', 'result_reopened',
    'detailed_report_attached',
    'learning_enrolled', 'learning_completed',
    'certificate_issued', 'certificate_renewed', 'certificate_upgraded', 'certificate_downgraded', 'certificate_revoked'
  ));
