# Issue 007 Manager Area: Replace Demo Workflows With Database-Backed Operations

## Problem

The Manager area contained several visual prototypes that displayed hardcoded
records and changed only browser memory. The affected screens included Doctor
Management, Room Management, Session Management, Reception, Walk-in
Appointments, Payment Management, Notices & Feedback, and Reports & Analytics.
The Reports screen was only a placeholder. The backend also had no Manager
operation API for payments, notices, feedback moderation, patient lookup, or
Manager report totals.

This meant that a refresh lost changes, two users could see different data,
and the UI could suggest that an appointment, payment, notice, or walk-in had
been saved when PostgreSQL had not changed.

## Why this is an issue

Manager actions affect operational and financial records. They must be
authenticated, authorized, validated against the existing relational data, and
persisted transactionally. A local array or a browser-generated ID is not a
valid source of truth for a hospital system and cannot be audited or shared
with Doctor, Patient, or Admin workflows.

## Findings and corrections

### 1. Doctor Management used local records

**Problem:**

- Previous page: `frontend/src/app/(manager)/manager/doctors/page.js`
- Doctor rows were initialized from local values and the create form did not
  persist a Doctor profile.
- There was no Manager action to activate or deactivate an existing Doctor.

**Correction:**

- The page now loads `/api/doctors` and `/api/specialisations`.
- Doctor profiles are created through `POST /api/doctors` using an existing
  User account and Specialisation.
- Active state is changed through `PATCH /api/doctors/{id}/active?value=...`.
- Backend files changed:
  - `backend/src/main/java/lk/medichannel/doctor/controller/DoctorController.java`
  - `backend/src/main/java/lk/medichannel/doctor/service/DoctorService.java`

The form intentionally uses an existing User ID because the Doctor table is a
profile linked to `users`; it must not create an unrelated browser-only staff
record.

### 2. Room Management used fake status values

**Problem:**

- Previous page: `frontend/src/app/(manager)/manager/rooms/page.js`
- Room rows were local data and displayed Occupied/Maintenance states that are
  not represented by the current Room table.

**Correction:**

- The page now reads `/api/rooms`, saves through the Room API, and toggles the
  persisted `is_active` value through the existing Room endpoint.
- The UI now displays only Active/Inactive because those are the states the
  database can actually prove.

### 3. Session Management used local schedules

**Problem:**

- Previous page: `frontend/src/app/(manager)/manager/sessions/page.js`
- Session schedules, doctors, rooms, and status changes were represented by
  local arrays.

**Correction:**

- The page now loads persisted sessions, active doctors, and active rooms.
- Create and edit use the Session API.
- Open, close, and cancel actions use the persisted Session endpoints.
- Doctor and Room IDs are selected from live API data, preventing references
  to removed or fictitious resources.

### 4. Reception and Walk-in were not saving appointments

**Problem:**

- Previous page: `frontend/src/app/(manager)/manager/walk-in/page.js`
- Walk-in appointments were generated with `Date.now()` and stored in React
  state. The page itself stated that it still needed an appointment API.
- Reception had no complete persisted registration and status workflow.

**Correction:**

- `frontend/src/app/(manager)/manager/reception/page.js` now loads today's
  appointments, registered patients, and today's sessions from the API.
- Walk-in registration creates a real appointment through `POST /api/appointments`.
- Check-in and status changes use
  `PATCH /api/manager/appointments/{id}/status`.
- `frontend/src/app/(manager)/manager/walk-in/page.js` reuses the same real
  Reception workflow so the two menu entries cannot drift into separate fake
  implementations.
- The date is generated in the browser's local timezone rather than by a UTC
  string conversion, avoiding an incorrect queue date around midnight.

The workflow selects an existing Patient and Session because the current
database requires encrypted Patient identity fields and a valid Session
foreign key. It does not pretend to create a complete patient registration
from only a name and phone number.

### 5. Payment Management had no persistence or backend ownership

**Problem:**

- Previous page: `frontend/src/app/(manager)/manager/payments/page.js`
- The payment list and totals were local/demo data.
- There was no Manager payment entity or controller in the backend.

**Correction:**

Added:

- `backend/src/main/java/lk/medichannel/manager/entity/Payment.java`
- `backend/src/main/java/lk/medichannel/manager/repository/PaymentRepository.java`
- Payment operations in
  `backend/src/main/java/lk/medichannel/manager/service/ManagerOperationsService.java`
- Payment routes in
  `backend/src/main/java/lk/medichannel/manager/controller/ManagerOperationsController.java`

The API supports listing, creating, and updating payment records. It validates
the appointment, prevents duplicate payments for one appointment, synchronizes
the appointment's payment status/method, and records the authenticated Manager
as `recorded_by` for new payments.

### 6. Notices and feedback were not real operational records

**Problem:**

- Previous page: `frontend/src/app/(manager)/manager/notices/page.js`
- Notices and feedback were displayed and changed locally.
- No Manager API existed for notice lifecycle or feedback moderation.

**Correction:**

Added:

- `backend/src/main/java/lk/medichannel/manager/entity/Notice.java`
- `backend/src/main/java/lk/medichannel/manager/entity/Feedback.java`
- `backend/src/main/java/lk/medichannel/manager/repository/NoticeRepository.java`
- `backend/src/main/java/lk/medichannel/manager/repository/FeedbackRepository.java`

The page now uses `/api/manager/notices` for create, update, list, and
deactivate operations. Feedback is loaded from PostgreSQL and moderation is
persisted through `/api/manager/feedback/{id}`. Notice dates are converted to
Asia/Colombo instants and expiry dates include the selected calendar day.

### 7. Reports was a placeholder

**Problem:**

- Previous page: `frontend/src/app/(manager)/manager/reports/page.js`
- It did not calculate any values from the database.

**Correction:**

The page now loads `/api/manager/reports` and supports date-range, doctor,
session type, appointment status, payment status, and payment method filters.
The backend calculates total, completed, cancelled, and no-show appointments;
paid and pending payments; paid and pending revenue; separate Cash and Card
payment counts and revenue; active notices; and average feedback rating from
the persisted tables. Filters are applied server-side using the appointment's
session date and doctor, so payment and feedback figures remain consistent
with the selected operational scope.

### 8. Authorization and error handling

**Correction:**

- All new Manager operation routes are protected by
  `@PreAuthorize("hasRole('MANAGER')")`.
- Frontend requests use the shared `apiFetch` and `userApiError` handling so
  401/403/404/409/network/server responses are visible as user-safe messages.
- The pages show loading, empty, success, error, and retry states rather than
  silently falling back to invented records.
- Request validation remains in the service layer so direct API callers cannot
  bypass the frontend checks.

Shared backend files:

- `backend/src/main/java/lk/medichannel/manager/controller/ManagerOperationsController.java`
- `backend/src/main/java/lk/medichannel/manager/dto/ManagerOperationDtos.java`
- `backend/src/main/java/lk/medichannel/manager/service/ManagerOperationsService.java`

## Verification

- `npm run build` from `frontend` — passed.
- `mvn -f backend/pom.xml test -q` — passed.
- `git diff --check` — required before commit.
- Manual verification should use a Manager account and confirm that each
  create/update/status action remains after refresh and is visible in the
  corresponding PostgreSQL table.

## Remaining product boundary

This issue implements the Manager workflows against the current schema and
existing domain APIs. It does not invent a new patient-registration schema or
change the database contract. If the product later needs reception staff to
register a brand-new patient from the Walk-in screen, that should be a separate
schema/API issue covering encrypted identity creation, consent, validation,
and duplicate-patient handling.
