# Issue 004 — Frontend validation and friendly API errors

## Summary

The frontend had partial validation, inconsistent error messages, and several screens that stored changes only in React state. This allowed the UI to display success even when no database request was made. The frontend must validate predictable input locally, show accessible field-level messages, and still treat the backend as authoritative.

## Findings and corrections

### Issue 1 — Frontend rules did not match backend rules

**Severity:** High  
**Status:** Fixed in this change

The registration page accepted passwords containing only a letter and number, while the backend requires a letter, number, and symbol. Length limits for names, emails, addresses, descriptions, reasons, and fees were also missing from several forms.

Shared Zod schemas were added under `frontend/src/lib/validation/schemas.js`. They mirror the backend limits and are reusable by registration, login, booking, rooms, specialisations, doctors, and sessions.

### Issue 2 — Error presentation depended on browser alerts

**Severity:** Medium  
**Status:** Fixed in this change

Manager forms used `alert()` for validation and success messages. Alerts interrupt the workflow, cannot identify the invalid field, and are not a consistent accessible UI.

Reusable `FieldError`, `FormError`, and `FormSuccess` components were added under `frontend/src/components/ui/FormMessages.jsx`. New validation feedback should be rendered next to the field and in a form-level banner where appropriate.

### Issue 3 — API errors were exposed without a common user-friendly mapping

**Severity:** High  
**Status:** Fixed in this change

The API helper exposed raw messages or generic status text. A shared `ApiError` and `userApiError` mapping now provides suitable wording for validation, authentication, authorization, not-found, conflict, server, and network failures.

### Issue 4 — Patient login bypassed the backend

**Severity:** Critical  
**Status:** Corrected in this change

The patient login page accepted a hard-coded demo account and wrote directly to local storage. It did not authenticate against Spring Boot.

The page must use the Next.js `/api/auth/login` proxy so the server can issue the HTTP-only authentication cookie. The demo account must not be treated as real authentication.

### Issue 5 — Management screens used local mock state instead of persistence

**Severity:** High  
**Status:** Follow-up integration work

Doctors, sessions, rooms, specialisations, walk-in appointments, payments, and consultation pages contain local demonstration data and local state changes. They need API wiring using real database IDs before they can be considered complete. Validation added in this change prevents invalid local input, but it cannot make a mock screen persistent.

### Issue 7 — Admin user management was demo-only

**Severity:** Critical  
**Status:** Fixed in this change

The admin user-management page displayed three hard-coded accounts, created new rows only in React state, changed active status only in the browser, and reported password validation success without changing a backend account. A refresh therefore lost every change and no PostgreSQL record was created or updated.

The page at `frontend/src/app/(admin)/admin/users/page.js` now uses the secured Spring Boot admin endpoints:

- `GET /api/admin/users?page=0&size=100` loads the current users from the database.
- `POST /api/admin/users` creates a real Doctor or Manager account with a hashed temporary password.
- `PATCH /api/admin/users/{id}/active?value=...` persists activation changes and records the audit event.
- `POST /api/admin/users/{id}/reset-password` persists a new temporary password and requires a change at the next login.

The browser calls these endpoints through `frontend/src/app/(auth)/api/backend/[...path]/route.js`. This same-origin proxy forwards the Next.js HTTP-only authentication cookie to Spring Boot. Direct browser calls from port 3000 to port 8080 cannot carry that cookie reliably, so bypassing the proxy caused the page to report a connection failure even while both services were running.

The frontend validates the same name, email, role, and password rules as the backend and displays field-level and request-level errors. The Admin role is intentionally not offered in this form because the backend protects administrator creation through the initial bootstrap configuration.

The backend response now includes `fullName` so the real staff name can be shown. Development seed rows contain documented non-decryptable placeholder ciphertext; `AuthService` uses safe display fallbacks for those rows rather than exposing encrypted database values or failing the whole list request. Newly created application records use normal encrypted values.

### Issue 6 — Booking and profile pages lacked complete validation/error state

**Severity:** Medium  
**Status:** Partially fixed in this change

Reason-for-visit length, profile field limits, and backend conflict/network messages need shared validation and visible form errors. The appointment reason schema and common error mapping are now available; remaining API wiring is part of Issue 5.

### Issue 8 — Admin audit logs were demo-only

**Severity:** High  
**Status:** Fixed in this change

The audit-log page displayed hard-coded activities and invented `Success`, `Failed`, and `Pending` statuses. Those values were not stored in the `audit_logs` table, so the page could show records that did not exist and could not reflect actual administrative activity.

The page at `frontend/src/app/(admin)/admin/audit-logs/page.js` now loads `GET /api/admin/audit-logs` through the authenticated same-origin proxy. It displays the real actor user ID, action, entity type and ID, IP address, and `createdAt` timestamp. Backend pagination is used for large audit histories, and search is executed by the database against action, entity, and IP fields.

The summary cards now show real values: total activities, records on the current page, current page number, and the latest loaded activity date. No local sample records or status values are generated by the frontend.

### Issue 9 — Logout controls only navigated to the login page

**Severity:** High  
**Status:** Fixed in this change

The Admin, Manager, and Doctor sidebars used links to `/login` instead of calling the logout endpoint. Navigation alone did not clear the HTTP-only authentication cookie, so the browser could still hold an active session.

The shared `frontend/src/components/layout/LogoutButton.js` now calls `POST /api/auth/logout`, waits for the server-side cookie-clearing request, and redirects to the login page. The backend also records `LOGOUT_SUCCEEDED` for authenticated users before clearing its cookie. The logout endpoint remains safe for unauthenticated requests.

The audit table labels were clarified from `Actor` and `Details` to `Performed By` and `Affected Resource`. The displayed local IPv6 loopback address is also rendered as `::1 (local)` for readability. These are presentation changes only; the underlying audit values remain database-backed.

## Acceptance criteria

1. Frontend validation mirrors backend constraints for all implemented forms.
2. Password validation requires 8–72 characters, a letter, a number, and a symbol.
3. Validation messages appear beside the relevant field and use accessible alert/status roles.
4. API status failures produce friendly messages without exposing technical details.
5. Patient login uses the backend authentication proxy, not hard-coded credentials.
6. Mock-only management screens are clearly treated as incomplete until their API integrations are implemented.
