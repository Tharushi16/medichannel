BEGIN;

-- Keep pharmacy workflow state beside the encrypted prescription. The medicine
-- details remain encrypted; pharmacy staff only receive them through the
-- pharmacy-authorized API after the doctor completes the consultation.
ALTER TABLE consultations
    ADD COLUMN IF NOT EXISTS prescription_status VARCHAR(20) NOT NULL DEFAULT 'NONE',
    ADD COLUMN IF NOT EXISTS prescription_dispensed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS prescription_dispensed_by BIGINT REFERENCES users(id);

ALTER TABLE consultations
    DROP CONSTRAINT IF EXISTS consultations_prescription_status_check;
ALTER TABLE consultations
    ADD CONSTRAINT consultations_prescription_status_check
        CHECK (prescription_status IN ('NONE','PENDING','DISPENSED'));

UPDATE consultations
SET prescription_status = CASE
    WHEN prescription_encrypted IS NULL OR prescription_encrypted = '' THEN 'NONE'
    ELSE 'PENDING'
END
WHERE prescription_status = 'NONE';

COMMIT;
