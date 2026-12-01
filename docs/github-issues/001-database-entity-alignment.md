# Database and JPA Entity Alignment

## Title

Align the database configuration and migration with the MediChannel security requirements

## Scope

This issue covers only the database schema, SQL migrations, configuration, and
the JPA entities already present in the repository. It does not cover feature
implementations that have not been started yet.

## Issue list

### 1. Database name was inconsistent

The repository used both `medichannel` and `medichannel_db`:

- `.env.example` used `medichannel` for `POSTGRES_DB`.
- `backend/src/main/resources/application.yml` used `medichannel_db` as the Spring default.
- `infra/docker-compose.yml` used `medichannel_db` as its default.
- `database/schema.sql` and `backend/docs/db.commad.md` documented different names.

This is incorrect because the application, setup process, Docker configuration,
and documentation can connect to different PostgreSQL databases.

Resolution: use `medichannel_db` everywhere.

### 2. V3 migration referenced columns that do not exist

The original `database/migrations/V3__encrypted_patient_registration.sql`
contained:

```sql
ALTER TABLE users ALTER COLUMN full_name TYPE TEXT;
ALTER TABLE patients ALTER COLUMN date_of_birth TYPE TEXT;
```

The schema contains `full_name_ciphertext` and
`date_of_birth_ciphertext`, not `full_name` or `date_of_birth`. Running the
migration after `database/schema.sql` therefore fails.

Resolution: remove those invalid alterations and keep only idempotent additions
required by the current `User` and `AuditLog` entities.

### 3. Date of birth must remain encrypted

The assignment requires AES-256-GCM encryption for the patient email, full
name, NIC, date of birth, phone, address, reason for visit, consultation data,
and chat messages.

Therefore this design is correct:

- `backend/src/main/java/lk/medichannel/patient/Patient.java`
  - `String dateOfBirthEncrypted`
  - `@Column(name = "date_of_birth_ciphertext")`
- `backend/src/main/java/lk/medichannel/auth/AuthService.java`
  - encrypts `request.dateOfBirth().toString()` before saving
- `database/schema.sql`
  - `date_of_birth_ciphertext TEXT NOT NULL`
- `database/seed/seed.sql`, `database/tests/database-validation.sql`, and
  `database/erd/medichannel-erd.md`
  - use the ciphertext column

The earlier change to `DATE` and `LocalDate` persistence was incorrect for this
assignment. `LocalDate` is still correct for validating the incoming request;
the persisted value must be encrypted text.

### 4. Entity nullability metadata did not fully describe the schema

These database columns are `NOT NULL`, but the Java annotations did not state
that clearly:

- `backend/src/main/java/lk/medichannel/appointment/entity/Appointment.java`
  - `booked_at`
- `backend/src/main/java/lk/medichannel/session/entity/Session.java`
  - `created_at`, `updated_at`
- `backend/src/main/java/lk/medichannel/specialisation/entity/Specialisation.java`
  - `created_at`

Resolution: add `nullable = false` to those mappings. This keeps the entity
metadata consistent with PostgreSQL and makes `ddl-auto=validate` more useful.
