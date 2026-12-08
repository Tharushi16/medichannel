BEGIN;

-- Link operational notifications to the appointment or consultation that
-- requires action. This lets payment and dispensing workflows clear only the
-- notification that was completed, instead of clearing unrelated alerts.
ALTER TABLE notifications
    ADD COLUMN IF NOT EXISTS reference_type VARCHAR(40),
    ADD COLUMN IF NOT EXISTS reference_id BIGINT;

-- Backfill notifications created before references were introduced. Existing
-- notification messages contain the consultation number, so the relationship
-- can be recovered without exposing encrypted medical data.
UPDATE notifications n
SET reference_type = 'CONSULTATION',
    reference_id = substring(n.message FROM 'Consultation #([0-9]+)')::BIGINT
WHERE n.notification_type IN ('PRESCRIPTION_READY', 'PAYMENT_REVIEW')
  AND n.reference_id IS NULL
  AND n.message ~ 'Consultation #[0-9]+';

UPDATE notifications n
SET reference_type = 'APPOINTMENT',
    reference_id = c.appointment_id
FROM consultations c
WHERE n.notification_type = 'PAYMENT_REVIEW'
  AND n.reference_type = 'CONSULTATION'
  AND n.reference_id = c.id;

CREATE INDEX IF NOT EXISTS idx_notifications_reference
    ON notifications(notification_type, reference_type, reference_id, is_read);

COMMIT;
