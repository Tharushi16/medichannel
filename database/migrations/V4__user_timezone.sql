BEGIN;

-- Store each user's IANA timezone for local display without changing the
-- hospital timezone used for session scheduling and booking cutoffs.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS time_zone VARCHAR(64) NOT NULL DEFAULT 'UTC';

UPDATE users
SET time_zone = 'UTC'
WHERE time_zone IS NULL OR BTRIM(time_zone) = '';

COMMIT;
