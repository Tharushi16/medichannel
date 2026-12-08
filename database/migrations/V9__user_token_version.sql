BEGIN;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

ALTER TABLE users
    DROP CONSTRAINT IF EXISTS chk_users_token_version_non_negative;

ALTER TABLE users
    ADD CONSTRAINT chk_users_token_version_non_negative
        CHECK (token_version >= 0);

COMMIT;
