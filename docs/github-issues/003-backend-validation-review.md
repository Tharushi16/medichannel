# Issue 003 — Backend validation review and correction

## Summary

The existing backend already validates many important assignment rules, but validation was not consistent across DTOs, entities, controller parameters, services, and configuration. This issue records the exact gaps found and the local corrections applied.

The review was compared with `IT404050 Assignment 2 - MediChannel Brief.docx`, the PostgreSQL constraints in `database/schema.sql`, and the current Spring Boot implementation.

## Why validation must exist in more than one place

- DTO/entity validation gives the client an immediate, readable 400 response.
- Service validation protects business rules that depend on more than one field or database row.
- Database constraints protect data when SQL, another service, or a concurrent request bypasses the API.
- Configuration validation prevents the application from starting with unsafe or unusable security settings.

## Issue 1 — Room input did not mirror database limits

**Severity:** High  
**Status:** Fixed in this change

### Problem

`rooms.room_name` is `VARCHAR(100)` and `rooms.location` is `VARCHAR(150)`, but the `Room` entity had no Bean Validation annotations. `@Valid` in `RoomController` therefore did not validate either field length.

### Evidence

- `backend/src/main/java/lk/medichannel/room/entity/Room.java`
- `backend/src/main/java/lk/medichannel/room/controller/RoomController.java`
- `database/schema.sql` room definition

### Correction

Added `@NotBlank` and `@Size(max = 100)` to room names and `@Size(max = 150)` to locations. The controller still trims the name and rejects case-insensitive duplicates.

## Issue 2 — Specialisation requests bypassed `@Valid`

**Severity:** High  
**Status:** Fixed in this change

### Problem

`SpecialisationController` accepted an entity with `@RequestBody` but without `@Valid`. The service checked only blank names; names longer than the database limit could reach PostgreSQL.

### Correction

Added entity constraints, `@Valid` request handling, positive path-ID validation, and method validation on the controller.

## Issue 3 — Monetary values did not validate database precision

**Severity:** High  
**Status:** Fixed in this change

### Problem

Doctor and session fees use `NUMERIC(12,2)`, which permits at most 10 integer digits and 2 fractional digits. Java only checked that the values were non-negative. A value with too many digits could fail at persistence time instead of returning a clean validation response.

### Correction

Added `@Digits(integer = 10, fraction = 2)` to entity/request fields and fee query parameters. Service-level fee updates also reject values outside the same precision.

## Issue 4 — IDs and numeric query parameters were not consistently constrained

**Severity:** Medium  
**Status:** Fixed in this change

### Problem

Several `@PathVariable Long` and `@RequestParam` values had no positive-value validation. Invalid negative IDs were handled as not-found/database operations rather than input errors.

### Correction

Added method validation and positive constraints to appointment, doctor, room, specialisation, session, and admin endpoints. Delay values and optional room IDs are also validated.
Doctor search keywords are now bounded to 100 characters as well.

## Issue 5 — Session date validation used the host timezone

**Severity:** High  
**Status:** Fixed in this change

### Problem

`SessionService` used `LocalDate.now()`, which depends on the computer timezone. The brief requires Asia/Colombo behavior.

### Correction

All session-date comparisons now use `LocalDate.now(ZoneId.of("Asia/Colombo"))`. A same-day session must also have a future start time.

## Issue 6 — Authentication/configuration values were not fully validated

**Severity:** High  
**Status:** Fixed in this change

### Problem

Login passwords had no maximum length, the initial admin bootstrap accepted weak/non-email values, and JWT expiration accepted zero or negative values.

### Correction

Added login/password limits, startup checks for partially configured or weak initial-admin credentials, and a positive JWT expiration check.

## Issue 7 — Status validation did not verify session state

**Severity:** High  
**Status:** Fixed in this change

### Problem

Appointment status transitions were checked only against the appointment's current status. An appointment could be moved to `IN_CONSULTATION` while its session was not `IN_PROGRESS`.

### Correction

Appointment status updates now load the session and require `IN_PROGRESS` before entering consultation. Terminal/cancelled session state is rejected.

## Issue 8 — Invalid parameter/body errors were not all normalized

**Severity:** Medium  
**Status:** Fixed in this change

### Problem

The global handler covered validation bodies, access denial, illegal arguments, and state conflicts, but not malformed JSON, invalid enum/number conversion, missing query parameters, or method-level constraint violations.

### Correction

Added explicit JSON 400 handlers for `ConstraintViolationException`, `MethodArgumentTypeMismatchException`, `HttpMessageNotReadableException`, and `MissingServletRequestParameterException`.

## Issue 9 — Doctor and specialisation request models were too permissive

**Severity:** Medium  
**Status:** Fixed in this change

### Problem

Qualifications, biography, specialisation descriptions, and fee update parameters did not have consistent maximum-length/precision checks.

### Correction

Added bounded text validation and service-level checks. The existing soft-deactivation design remains; the physical `DELETE /api/doctors/{id}` endpoint is intentionally absent because historical records must not be deleted.

## Issue 10 — Validation test coverage was incomplete

**Severity:** Medium  
**Status:** Documented follow-up

### Problem

The current unit tests cover crypto and JWT only. They do not exercise controller validation, timezone boundaries, invalid numeric input, ownership, status/session consistency, or database constraint failures.

### Follow-up

Add Spring MVC and integration tests for each corrected validation rule, including PostgreSQL-backed tests for database constraints and concurrent operations.

## Acceptance criteria

1. Invalid room, specialisation, doctor, fee, ID, and session values return 400 JSON responses before persistence.
2. Same-day sessions are evaluated using Asia/Colombo time.
3. Appointment consultation status cannot bypass session state.
4. Weak/partial initial-admin configuration fails at startup with a clear message.
5. Invalid JSON, enum, numeric, and missing-parameter requests return consistent JSON errors.
6. Doctor history is preserved through deactivation; no physical delete endpoint is restored.
7. Backend tests and `git diff --check` pass after the corrections.
