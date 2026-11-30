BEGIN;

-- Authentication columns required by the User entity and AuthService.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS password_change_required BOOLEAN NOT NULL DEFAULT FALSE;

-- Audit request metadata required by AuditLog.
ALTER TABLE audit_logs
    ADD COLUMN IF NOT EXISTS ip_address VARCHAR(45);

COMMIT;
