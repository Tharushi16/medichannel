BEGIN;

-- UTC is the canonical application default. Existing explicit user timezone
-- preferences are preserved; users can change them from their profile.
ALTER TABLE users
    ALTER COLUMN time_zone SET DEFAULT 'UTC';

UPDATE users
SET time_zone = 'UTC'
WHERE time_zone IS NULL OR BTRIM(time_zone) = '';

COMMIT;
