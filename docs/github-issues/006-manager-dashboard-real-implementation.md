# Issue 006 Manager Dashboard Real Implementation

## Problem

The Manager Dashboard was a visual prototype. Its statistics were hardcoded
(`4` doctors, `3` active doctors, `24` patients and `12` appointments), so the
screen became incorrect as soon as the database changed. Its management cards
also used emoji symbols and plain anchors instead of the shared icon system and
Next.js navigation.

## Why this matters

The dashboard is the Manager's operational summary. It must show current data
from PostgreSQL and must not present values that cannot be traced to the
authenticated application state. A hardcoded appointment count can lead to
incorrect operational decisions.

## Correction

### Backend

Added:

- `backend/src/main/java/lk/medichannel/manager/controller/ManagerDashboardController.java`
- `backend/src/main/java/lk/medichannel/manager/service/ManagerDashboardService.java`
- `backend/src/main/java/lk/medichannel/manager/dto/ManagerDashboardDtos.java`

Added `GET /api/manager/overview`, protected by `MANAGER`. It returns:

- total Doctor profiles;
- active Doctor profiles;
- total patients;
- today's non-cancelled appointments, based on the session date in the
  `Asia/Colombo` timezone.

Repository count queries avoid loading complete tables into the application.

### Frontend

Updated:

- `frontend/src/app/(manager)/manager/dashboard/page.js`
- `frontend/src/app/(manager)/manager/dashboard/dashboard.css`

The page now loads its statistics through `apiFetch`, displays loading values,
shows a visible Retry action for API failures, and uses `@deemlol/next-icons`
for dashboard and management-card icons. Management cards now use Next.js
`Link` navigation.

## Scope note

The linked Manager sections are separate workflows. Some of those pages still
contain local/demo state and require their own implementation work; this issue
only makes the Manager Dashboard summary real and database-backed.

## Verification

- Run `mvn -f backend/pom.xml test -q`.
- Run `npm run build` from `frontend`.
- Confirm a Manager request to `/api/manager/overview` returns counts from the
  current `medichannel_db` data.
