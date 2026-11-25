-- Fixed scales of decisions and certificates (modules/governance-decisions/kinds.ts,
-- modules/certificates/kinds.ts, D-1009..D-1011).
ALTER TABLE "governance_decisions"
  ADD CONSTRAINT "governance_decisions_body_check" CHECK ("body" IN ('council', 'committee', 'center_head')),
  ADD CONSTRAINT "governance_decisions_family_check" CHECK (("body" = 'committee') = ("family_id" IS NOT NULL));

ALTER TABLE "professional_certificates"
  ADD CONSTRAINT "professional_certificates_level_check" CHECK ("level" BETWEEN 1 AND 3),
  ADD CONSTRAINT "professional_certificates_status_check" CHECK ("status" IN ('pending', 'valid', 'upgraded', 'downgraded', 'revoked')),
  ADD CONSTRAINT "professional_certificates_issued_check" CHECK (
    "status" = 'pending' OR ("number" IS NOT NULL AND "issued_at" IS NOT NULL AND "expires_at" IS NOT NULL)
  ),
  ADD CONSTRAINT "professional_certificates_ended_check" CHECK (
    ("status" IN ('upgraded', 'downgraded', 'revoked')) = ("ended_at" IS NOT NULL)
  );

-- One live certificate (pending or valid) per person and job family.
CREATE UNIQUE INDEX "professional_certificates_live_key" ON "professional_certificates"("person_id", "family_id")
  WHERE "status" IN ('pending', 'valid');

ALTER TABLE "certificate_events"
  ADD CONSTRAINT "certificate_events_kind_check" CHECK ("kind" IN ('issued', 'renewed', 'upgraded', 'downgraded', 'revoked'));

-- Report-card events of certificates (D-812 + D-1012).
ALTER TABLE "person_events" DROP CONSTRAINT "person_events_kind_check";
ALTER TABLE "person_events"
  ADD CONSTRAINT "person_events_kind_check" CHECK ("kind" IN (
    'assignment_started', 'assignment_ended', 'center_nominated', 'center_status', 'result_finalized', 'result_reopened',
    'learning_enrolled', 'learning_completed',
    'certificate_issued', 'certificate_renewed', 'certificate_upgraded', 'certificate_downgraded', 'certificate_revoked'
  ));
