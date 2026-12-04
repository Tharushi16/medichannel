# Issue 005 Doctor Dashboard Real Implementation

## Summary

The Doctor Dashboard pages were visual prototypes rather than a working Doctor workflow. They displayed hardcoded patients and sessions, changed statuses only in browser memory, and reported successful consultation saves without writing medical data to PostgreSQL.

This issue connects the Doctor area to the existing Spring Boot and PostgreSQL application, adds the missing consultation and chat backend, enforces Doctor/patient ownership, and removes the Doctor-facing demo records.

The changes are based on the Doctor requirements in `IT404050 Assignment 2 - MediChannel Brief.docx`: Doctors must see their own sessions and patient lists, operate the queue, complete or mark patients as no-show, record encrypted medical information, and use a private consultation chat.

## Problems found

### 1. Dashboard used static data

**Files:**

- `frontend/src/app/(doctor)/doctor/dashboard/page.js`

**Problem:** The page contained fixed patient names, appointment times, profile text, and summary values. The “View All Sessions” button had no action.

**Why this was an issue:** The Doctor could not see the authenticated Doctor’s actual sessions, queue, or appointments. The page showed information that did not come from the database.

### 2. Session management only changed React state

**Files:**

- `frontend/src/app/(doctor)/doctor/sessions/page.js`
- `backend/src/main/java/lk/medichannel/session/service/SessionService.java`

**Problem:** The frontend used fake sessions and local `setState` operations. It did not call the existing session and appointment endpoints. The frontend statuses also did not match the backend enums.

**Why this was an issue:** A refresh lost queue changes, another browser could not see them, and the Doctor could not operate the real session.

### 3. Patient list was hardcoded

**Files:**

- `frontend/src/app/(doctor)/doctor/patients/page.js`
- `backend/src/main/java/lk/medichannel/patient/`

**Problem:** The page showed four sample patients, including sample phone numbers. The backend had a patient entity and repository but no Doctor-scoped patient endpoint.

**Why this was an issue:** The Doctor was not seeing patients assigned to their own sessions, and sensitive sample contact information was displayed unnecessarily.

### 4. Consultation records were not persisted

**Files:**

- `frontend/src/app/(doctor)/doctor/consultations/page.js`
- `backend/src/main/java/lk/medichannel/consultation/`
- `database/schema.sql`

**Problem:** The frontend stored records only in browser memory and displayed a success message. The database already had encrypted consultation columns, but no Java consultation entity, repository, service, DTO, or controller existed.

**Why this was an issue:** Medical records disappeared after refresh and were never encrypted and saved by the application.

### 5. Online consultations and chat were demo-only

**Files:**

- `frontend/src/app/(doctor)/doctor/online-consultations/page.js`
- `backend/src/main/java/lk/medichannel/chat/`
- `database/schema.sql`

**Problem:** Patients, statuses, messages, diagnosis, notes, and prescriptions were all local sample data. The database had `chat_messages`, but the application had no chat entity, service, controller, or message authorization.

**Why this was an issue:** The online consultation workflow did not exist as a real patient-doctor interaction.

### 6. Appointment access was too broad for Doctors

**Files:**

- `backend/src/main/java/lk/medichannel/appointment/controller/AppointmentController.java`
- `backend/src/main/java/lk/medichannel/appointment/service/AppointmentService.java`

**Problem:** `GET /api/appointments` allowed a Doctor to receive appointments from every session. The service did not filter that result by the authenticated Doctor’s sessions.

**Why this was an issue:** Doctors must work with their own sessions and patients. Returning all appointment records violated least-privilege access.

### 7. Queue advancement could select an unavailable number

**File:**

- `backend/src/main/java/lk/medichannel/session/service/SessionService.java`

**Problem:** The old queue method blindly incremented `now_serving_number`.

**Why this was an issue:** A cancelled or no-show appointment number could be called. The queue must select the next active `BOOKED` or `ARRIVED` appointment.

### 8. No real-time server implementation existed

**Files:**

- `backend/src/main/java/lk/medichannel/config/`
- `backend/src/main/java/lk/medichannel/security/`
- `backend/src/main/java/lk/medichannel/chat/controller/`

**Problem:** There was no Spring WebSocket/STOMP broker, authenticated message interceptor, or chat message handler.

**Why this was an issue:** Queue and chat updates could not be delivered to other connected users securely.

## Changes made

### Backend workspace API

Added:

- `GET /api/doctor/overview`
- `GET /api/doctor/sessions`
- `GET /api/doctor/patients`
- `PATCH /api/doctor/appointments/{id}/status`

Files:

- `backend/src/main/java/lk/medichannel/doctor/controller/DoctorWorkspaceController.java`
- `backend/src/main/java/lk/medichannel/doctor/service/DoctorWorkspaceService.java`
- `backend/src/main/java/lk/medichannel/doctor/dto/DoctorWorkspaceDtos.java`

The service resolves the Doctor from the authenticated user ID. It returns only that Doctor’s sessions, appointments, and patients. Patient phone numbers are intentionally not returned because they are not required by the Doctor patient-list requirement.

### Consultation persistence and encryption

Added:

- `Consultation` entity mapped to `consultations`
- `ConsultationRepository`
- `ConsultationDtos`
- `ConsultationService`
- `ConsultationController`

The service encrypts diagnosis, advice, prescription, and consultation notes with the existing `CryptoService` before saving. It allows access only to the treating Doctor or the relevant patient. Managers and administrators are rejected from medical-record access.

Completed consultation records become read-only. Opening and saving records is audit logged without placing medical content in the audit log.

### Private chat persistence

Added:

- `ChatMessage` entity mapped to `chat_messages`
- `ChatMessageRepository`
- `ChatDtos`
- `ChatService`

Messages are encrypted before saving and limited to 1,000 characters. Only the treating Doctor and the relevant patient may read or send messages. Ended consultation chat is read-only.

### Queue correction

Updated `SessionService.callNextPatient` so it selects the next active appointment instead of blindly incrementing the queue number. Cancelled and no-show appointments are skipped.

Updated `AppointmentService.getAllAppointments` so a Doctor receives only appointments belonging to that Doctor’s sessions.

### WebSocket backend

Added:

- `backend/src/main/java/lk/medichannel/config/WebSocketConfig.java`
- `backend/src/main/java/lk/medichannel/security/JwtChannelInterceptor.java`
- `backend/src/main/java/lk/medichannel/chat/controller/ChatWebSocketController.java`
- `frontend/src/lib/realtime.js`
- `GET /api/auth/websocket-token`

STOMP connections require a Bearer token in the `CONNECT` frame. The interceptor validates the JWT, verifies the account is active, and checks that the token role still matches the database role.

The backend publishes session changes to `/topic/sessions/{sessionId}` and chat messages to `/topic/consultations/{consultationId}`.

The Doctor online-consultation UI now connects to the STOMP topic with a short-lived WebSocket-only token and falls back to authenticated REST polling when the local WebSocket endpoint is unavailable. A same-origin WebSocket-capable deployment proxy is still required for the hosted live demo.

### Frontend replacement

Updated:

- `frontend/src/app/(doctor)/doctor/dashboard/page.js`
- `frontend/src/app/(doctor)/doctor/sessions/page.js`
- `frontend/src/app/(doctor)/doctor/patients/page.js`
- `frontend/src/app/(doctor)/doctor/consultations/page.js`
- `frontend/src/app/(doctor)/doctor/online-consultations/page.js`

The pages now use `apiFetch`, show loading/error/empty states, use server statuses, send persistent actions to the backend, and no longer contain hardcoded Doctor patients or sessions.

The duplicate commented session implementation was removed because it duplicated the page logic and could mislead future maintenance.

## Local setup and authorization correction

### 8. Doctor role without a Doctor profile returned a misleading 403

**Files:**

- `backend/src/main/java/lk/medichannel/user/AdminUserController.java`
- `backend/src/main/java/lk/medichannel/doctor/service/DoctorWorkspaceService.java`
- `database/seed/doctor-dashboard-fixtures.sql`

**Problem:** An account could be created with the `DOCTOR` role while no row
existed in `doctors` for that user's ID. The Doctor endpoints correctly use
that row to resolve the authenticated Doctor and protect session ownership,
but the missing profile was surfaced to the UI as the generic “You do not have
permission” message.

**Correction:** Creating a Doctor account now creates a minimal pending Doctor
profile linked to the new user and the first active specialisation. The fixture
script also repairs older active Doctor accounts that were created before this
bootstrap existed. It intentionally marks the profile as pending manager setup
so it cannot be mistaken for a completed professional profile.

**Why this is required:** The role alone is not enough to identify which
Doctor's sessions and patients may be accessed. The relationship in `doctors`
is the ownership boundary used by the backend.

### 9. Fresh local seed data did not cover Doctor page date states

**Files:**

- `database/seed/doctor-dashboard-fixtures.sql`
- `scripts/setup-local-postgres.ps1`
- `README.md`

**Problem:** The base seed data did not reliably provide historical, current
and future Doctor sessions for testing the dashboard and date filters.

**Correction:** The local setup script now applies the Doctor fixture file
automatically whenever `-Seed` is supplied. The fixture is idempotent for its
date/type keys and creates historical completed/no-show appointments, a
current online queue and a future physical session using fictional data.

### 10. Retry controls were rendered as unstyled text

**Files:**

- `frontend/src/app/(doctor)/doctor/online-consultations/online-consultations.css`
- `frontend/src/app/(doctor)/doctor/doctor-layout.css`

**Problem:** The real API-backed pages introduced new error and retry class
names that were not covered by the older prototype stylesheet.

**Correction:** Added shared error/retry styling and the missing online
consultation layout styles. Retry is now a visible button with focusable
spacing, contrast and hover feedback.

### 11. Doctor fixture script used an ambiguous session variable

**File:**

- `database/seed/doctor-dashboard-fixtures.sql`

**Problem:** PostgreSQL interpreted `session_id` in the appointment `ON
CONFLICT` clause as either the PL/pgSQL variable or the table column.

**Correction:** Renamed the local variable to `new_session_id`. This removes
the ambiguity and allows the complete transaction to commit. A failed run is
safe because the script uses a transaction and PostgreSQL rolls it back.

### 12. Doctor fixture selected an already occupied room

**File:**

- `database/seed/doctor-dashboard-fixtures.sql`

**Problem:** The fixture initially selected the first active room once and
reused it for every Doctor. PostgreSQL correctly rejected a future session
when that room already had an overlapping session through the
`ex_room_session_overlap` exclusion constraint.

**Correction:** The fixture now selects an active room that is free for the
future date and time for each Doctor. If no room is available, the future
physical session is skipped while the historical and current online fixtures
can still be committed.

## Verification

- `mvn -f backend/pom.xml test -q` passed.
- `npm run build` passed.
- Hibernate still uses `ddl-auto: validate`; no existing database columns were renamed or removed.
- The existing `consultations` and `chat_messages` schema is now mapped by Java entities.

## Follow-up before production submission

1. Add the same-origin WebSocket upgrade proxy to the hosted deployment so the live STOMP path is used without the polling fallback.
2. Add integration tests for Doctor ownership, consultation privacy, chat privacy, queue skipping, and completed-record read-only behaviour.
3. Replace placeholder encrypted seed values with ciphertext generated using the configured development encryption key if seed consultation records must be readable locally.
