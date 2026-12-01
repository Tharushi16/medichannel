# Issue 002 — Application implementation review against the MediChannel brief

## Summary

The database and existing JPA entity alignment is treated as complete for this review. This issue records the next-layer problems found in the current backend, frontend, security configuration, business rules, and local-development workflow.

The review was compared with `IT404050 Assignment 2 - MediChannel Brief.docx`, especially the role rules, ownership rules, BR-01–BR-11, RT-01–RT-04, privacy requirements, and technical requirements.

## Status convention

- **Fixed in this change** means the repository contains a correction and the relevant tests/checks were run.
- **Documented follow-up** means the issue is a larger feature area that should not be invented or silently represented as complete. It remains visible here so it cannot be mistaken for a finished requirement.

## Issue 1 — State-changing API endpoints did not enforce roles

**Severity:** Critical  
**Status:** Fixed in this change

### Problem

`SecurityConfig` required only authentication for most API requests. Apart from `AdminUserController`, controllers did not declare role restrictions. Therefore an authenticated CUSTOMER could call endpoints intended for managers, doctors, or administrators, such as creating doctors, changing sessions, creating specialisations, and changing appointment status.

### Evidence

- `backend/src/main/java/lk/medichannel/security/SecurityConfig.java`
- `backend/src/main/java/lk/medichannel/doctor/controller/DoctorController.java`
- `backend/src/main/java/lk/medichannel/session/controller/SessionController.java`
- `backend/src/main/java/lk/medichannel/specialisation/controller/SpecialisationController.java`
- `backend/src/main/java/lk/medichannel/appointment/controller/AppointmentController.java`

### Why this is an issue

The brief defines CUSTOMER, DOCTOR, MANAGER, and ADMIN responsibilities. Authentication proves identity, but it does not prove that the identity is allowed to perform a particular operation. Without server-side role checks, the frontend cannot protect the system.

### Correction

Role restrictions were added at controller methods. Public read/search endpoints are explicitly public, while management, doctor, and appointment operations require the appropriate role.

## Issue 2 — Patient ownership was trusted from request data

**Severity:** Critical  
**Status:** Fixed in this change

### Problem

`AppointmentRequest` accepted `patientId`, and appointment service methods used that value without comparing it with the authenticated user. Appointment lookup, history, cancellation, and status operations also lacked ownership checks.

### Evidence

- `backend/src/main/java/lk/medichannel/appointment/dto/AppointmentRequest.java`
- `backend/src/main/java/lk/medichannel/appointment/service/AppointmentService.java`
- `backend/src/main/java/lk/medichannel/appointment/controller/AppointmentController.java`

### Why this is an issue

Any logged-in user could submit another patient ID, read another patient's appointment metadata, or cancel another patient's appointment. This violates the brief's server-side ownership requirement and exposes healthcare workflow data.

### Correction

CUSTOMER appointment creation now derives the patient from the authenticated account. CUSTOMER reads and cancellation are checked against the patient owner. Doctor access is checked against the doctor assigned to the appointment session. Manager and ADMIN access remains role-controlled.

## Issue 3 — Guest search was blocked

**Severity:** High  
**Status:** Fixed in this change

### Problem

The brief allows guests to search doctors, specialisations, and available sessions, but the security configuration required authentication for those GET requests.

### Why this is an issue

An unauthenticated visitor could not use the public discovery flow required before registration/login.

### Correction

Safe GET search/read routes for doctors, specialisations, and sessions are now explicitly public. State-changing methods remain protected.

## Issue 4 — Booking cutoff and cancellation rules were missing

**Severity:** High  
**Status:** Fixed in this change

### Problem

Appointment booking checked only `OPEN` status. It did not enforce the one-hour physical or 30-minute online cutoff. Cancellation allowed any BOOKED appointment to be cancelled regardless of the three-hour rule or payment state.

### Why this is an issue

This violates BR-05 and BR-07 and allows bookings after a consultation has effectively started or late cancellations that the assignment explicitly disallows.

### Correction

Booking now calculates the session start in `Asia/Colombo` and rejects requests after the type-specific cutoff. Cancellation now requires an unpaid BOOKED appointment and rejects cancellation inside the three-hour window. The appointment row remains and is marked `CANCELLED`.

## Issue 5 — Session overlap checks were vulnerable to concurrent writes

**Severity:** High  
**Status:** Fixed in this change

### Problem

Doctor/room overlap was checked using a read followed by an insert/update. Two concurrent requests could both pass the check before either committed.

### Why this is an issue

BR-02 requires no overlapping doctor or room sessions. A check-then-write sequence is not sufficient under concurrency.

### Correction

Session create/update transactions now use serializable isolation so PostgreSQL serializes conflicting scheduling operations. The existing overlap predicates remain the validation rule.

## Issue 6 — Session queue workflow was incomplete

**Severity:** High  
**Status:** Partially fixed in this change

### Problem

There was no protected operation to start a session or advance `now_serving_number`. The frontend therefore used hardcoded/simulated queue values.

### Why this is an issue

The live queue requirement depends on the server being the source of truth. Client-side simulation cannot notify real patients or preserve queue state across browsers.

### Correction

Protected backend operations were added for starting a session and calling the next queue number. The actual WebSocket delivery remains a documented follow-up because no WebSocket/STOMP handler existed in the repository.

## Issue 7 — Hard deletion of doctors conflicted with history preservation

**Severity:** High  
**Status:** Fixed in this change

### Problem

`DELETE /api/doctors/{id}` physically deleted a doctor, while the brief requires staff activation/deactivation and preservation of historical records.

### Why this is an issue

Deleting a doctor can break historical sessions, appointments, reporting, and audit references.

### Correction

The hard-delete endpoint was removed. Doctor lifecycle is handled through deactivation instead.

The doctor service also now verifies that a linked account exists, is active,
and has the `DOCTOR` role before a doctor profile can be created or reassigned.

## Issue 8 — Room management had no backend API

**Severity:** High  
**Status:** Fixed in this change

### Problem

The repository contained a room entity and repository, but no controller or service endpoint. The manager room screen therefore could not persist room creation, edits, or active/inactive state.

### Why this is an issue

BR-01 requires physical sessions to reference a real room, and managers must be able to manage rooms. A UI-only room list cannot participate in the server's availability checks.

### Correction

Role-protected room create, update, active-state, list, and active-list endpoints were added under `/api/rooms`. Names are normalized and duplicate names are rejected.

## Issue 9 — Frontend forms and API paths were not connected

**Severity:** High  
**Status:** Fixed in this change

### Problem

The patient registration form wrote to `localStorage` instead of calling the backend, omitted required NIC/gender fields, and redirected to an unavailable route. The appointments page called a nonexistent API path and used POST while the backend expected PATCH.

### Why this is an issue

The UI could appear successful while creating no database account or appointment. This is a practical integration failure, not only a visual problem.

### Correction

The registration form now calls the Next.js authentication proxy with the backend field names and the appointments page uses the existing backend route/method. The Next.js registration proxy now stores the HTTP-only authentication cookie consistently with login.

The public doctor page now reads the public active-doctor endpoint, and the
patient dashboard reads the authenticated user through a server-side cookie
proxy instead of displaying a TODO-only screen.

## Issue 10 — Frontend production build failed

**Severity:** High  
**Status:** Fixed in this change

### Problem

`npm run build` failed during generated type checking because JavaScript pages were included while `allowJs` was disabled.

### Evidence

The build stopped at `.next/types/app/(admin)/admin/audit-logs/page.ts` with a missing declaration error for the JavaScript page module.

### Correction

The JavaScript application is now explicitly allowed in `tsconfig.json` with JavaScript type checking disabled. This matches the repository's current `.js/.jsx` frontend implementation.

## Issue 11 — `.env` was not loaded by Spring Boot

**Severity:** High  
**Status:** Fixed in this change

### Problem

The README instructed developers to create `.env`, but Spring Boot does not automatically load a root dotenv file. A fresh machine could therefore start with default credentials and blank JWT/encryption/HMAC secrets.

### Why this is an issue

The application either connects to the wrong database/password or fails during startup because `CryptoService` correctly rejects missing secrets.

### Correction

A PowerShell runner now loads the root `.env` values into the process before starting Maven. The README and frontend environment example document the required local variables. Database setup remains explicit and uses `medichannel_db`.

## Issue 12 — Global error handling was incomplete

**Severity:** Medium  
**Status:** Fixed in this change

### Problem

`ApiExceptionHandler` handled only a few exception types. `IllegalStateException`, entity-not-found errors, data-integrity errors, and unexpected failures could return inconsistent responses.

### Why this is an issue

The technical requirements call for consistent JSON errors and appropriate HTTP status codes. Inconsistent responses make frontend handling unreliable and can expose implementation details.

### Correction

Handlers were added for common conflict, not-found, access-denied, database-integrity, and generic server failures. Unexpected server messages are no longer returned to clients.

## Issue 13 — CORS was broader than the requirement

**Severity:** Medium  
**Status:** Fixed in this change

### Problem

`SpecialisationController` declared `@CrossOrigin(origins = "*")` while the application uses credentialed cookies and a configured frontend origin.

### Why this is an issue

The brief requires CORS to allow the frontend only. Wildcard controller CORS can bypass the intended deployment configuration and is incompatible with credentialed requests.

### Correction

The controller-level wildcard CORS declaration was removed. The centralized configured CORS policy is now the only policy.

## Issue 14 — Automated coverage was too small

**Severity:** Medium  
**Status:** Documented follow-up

### Problem

The backend test suite currently covers only CryptoService and JwtService. It does not test authorization, ownership, lockout, booking cutoffs, cancellation windows, overlap concurrency, or schema integration.

### Why this is an issue

The corrected rules can regress without integration tests. Passing three unit tests is not evidence that the application satisfies the assignment workflow.

### Follow-up

Add Spring integration tests using PostgreSQL/Testcontainers or a dedicated test database, plus frontend route/API tests.

## Issue 15 — Required feature modules are still not implemented

**Severity:** High  
**Status:** Documented follow-up

### Problem

The `chat`, `consultation`, `feedback`, `notice`, `notification`, and `report` backend packages contain README placeholders only. The repository also has no actual STOMP configuration/handlers.

### Why this is an issue

These are explicit assignment requirements, including encrypted private consultation chat and privacy restrictions preventing MANAGER/ADMIN access to medical notes and chat messages.

### Follow-up

Implement each module with DTO validation, role/ownership checks, AES-256-GCM field handling where required, audit behavior, and WebSocket subscription/message authorization. This is intentionally not represented as complete by the corrections in this issue.

## Verification performed

- `mvn -f backend/pom.xml test` — passed after dependency resolution; 3 tests passed.
- `npm run build` — passed after the JavaScript route/type configuration and invalid page-export corrections.
- `git diff --check` — required after all edits.

## Acceptance criteria

1. A CUSTOMER cannot perform manager/admin/doctor mutations or access another patient's appointment.
2. Guest doctor/specialisation/session searches work without a JWT.
3. Booking and cancellation cutoffs use `Asia/Colombo` and preserve cancelled rows.
4. Session scheduling rejects overlapping operations under concurrent requests.
5. A doctor cannot be physically deleted through the API.
6. Registration and appointment UI requests reach the backend using the correct fields and methods.
7. The frontend production build completes.
8. A documented local command loads `.env` before starting Spring Boot.
9. Remaining feature modules and test coverage are clearly tracked instead of being mistaken for finished functionality.
