BEGIN;

-- Cashiers and pharmacy staff are authenticated staff accounts, not variants
-- of Manager. Keeping them as explicit enum-like values lets the backend and
-- route guards apply least-privilege rules to each future workspace.
ALTER TABLE users
    DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
    ADD CONSTRAINT users_role_check
        CHECK (role IN ('ADMIN','MANAGER','DOCTOR','CASHIER','PHARMACY','CUSTOMER'));

COMMIT;
