# MediChannel – Software Test Plan

## 1. Introduction

This document describes the software testing strategy and test cases for the MediChannel Hospital Channeling and Online Consultation Management System.

The purpose of this test plan is to verify that the system operates correctly, securely, and reliably according to its functional and non-functional requirements.

Testing covers frontend functionality, backend APIs, database operations, authentication, authorization, appointment management, online consultations, real-time communication, data protection, and deployment health.

## 2. Testing Objectives

The main objectives are:

- Verify user registration and authentication functionality.
- Ensure role-based access control works correctly.
- Prevent unauthorized access to sensitive medical information.
- Verify appointment booking and cancellation rules.
- Prevent duplicate bookings and appointment number conflicts.
- Verify session and consultation room scheduling.
- Ensure sensitive information is encrypted.
- Verify secure WebSocket communication.
- Test notifications and real-time updates.
- Verify database consistency and caching behavior.
- Ensure the application operates correctly after deployment.

## 3. Testing Scope

The following system components are included:

1. Authentication and Registration
2. Role-Based Access Control
3. User Ownership and Permissions
4. Doctor and Patient Management
5. Session Management
6. Appointment and Booking Management
7. Consultation and Chat Management
8. Payment and Notification Management
9. Database Security and Encryption
10. WebSocket Communication
11. Caching and Performance
12. Deployment and Application Health

## 4. Testing Environment

| Component | Testing Environment |
|---|---|
| Frontend | Next.js |
| Backend | Spring Boot |
| Database | PostgreSQL |
| API Testing | Postman |
| Backend Testing | JUnit 5 and Mockito |
| Frontend Testing | Browser-based testing |
| WebSocket Testing | WebSocket / STOMP client |
| Database Testing | PostgreSQL queries |
| Version Control | Git and GitHub |
| Deployment Testing | Configured deployment environment |

## 5. Test Case Documentation

The following test cases are designed to verify the major functional and security requirements of MediChannel.

### 5.1. Authentication and Registration Testing

| Test ID | Test Scenario | Test Procedure | Expected Result |
|---|---|---|---|
| TC-001 | Valid patient registration | Submit registration with valid required information. | Patient account is created successfully. |
| TC-002 | Invalid email validation | Register using an incorrectly formatted email address. | Registration is rejected with a validation message. |
| TC-003 | Duplicate registration | Register using an email or identity already associated with an account. | Duplicate account creation is prevented. |
| TC-004 | Password validation | Register using a password that does not meet password requirements. | Registration is rejected with an appropriate validation error. |
| TC-005 | Login with valid credentials | Submit a valid registered email and password. | Authentication succeeds and the appropriate access token is issued. |
| TC-006 | Login lockout | Submit incorrect passwords repeatedly until the configured failed-attempt threshold is reached. | Further login attempts are restricted according to the configured lockout policy. |

### 5.2. Role-Based Access Control and Ownership Testing

| Test ID | Test Scenario | Test Procedure | Expected Result |
|---|---|---|---|
| TC-007 | Patient role permissions | Access patient-authorized endpoints using a patient account. | Only permitted patient operations are accessible. |
| TC-008 | Doctor role permissions | Access doctor-specific endpoints using a doctor account. | Doctor-authorized operations are accessible. |
| TC-009 | Manager role permissions | Access management endpoints using a manager account. | Only permitted management operations are accessible. |
| TC-010 | Administrator role permissions | Access administrator endpoints using an administrator account. | Administrator-authorized operations are accessible. |
| TC-011 | Unauthorized role access | Attempt to access an administrator endpoint using a patient account. | Access is denied with HTTP 403. |
| TC-012 | Patient ownership verification | Attempt to access another patient's appointment or consultation using the first patient's account. | Access is denied and unauthorized data is not disclosed. |
| TC-013 | Manager medical-data denial | Attempt to access confidential patient consultation notes using a manager account. | Access is denied unless an explicitly authorized permission exists. |
| TC-014 | Administrator medical-data denial | Attempt to access confidential medical records using an administrator account. | Access is denied unless an explicitly authorized permission exists. |
| TC-015 | Expired JWT token | Access a protected endpoint using an expired authentication token. | Request is rejected with HTTP 401. |

### 5.3. Session and Appointment Testing

| Test ID | Test Scenario | Test Procedure | Expected Result |
|---|---|---|---|
| TC-016 | Session overlap prevention | Create two sessions for the same doctor with overlapping time periods. | Conflicting session creation is rejected. |
| TC-017 | Consultation room overlap prevention | Attempt to assign the same consultation room to two overlapping consultations. | Room scheduling conflict is prevented. |
| TC-018 | Booking cut-off validation | Attempt to book an appointment after the configured booking cut-off time. | Booking is rejected according to the booking policy. |
| TC-019 | Valid appointment booking | Book an available appointment slot using a valid patient account. | Appointment is created successfully. |
| TC-020 | Concurrent last-slot booking | Send simultaneous booking requests from multiple patients for the final available slot. | Only one booking succeeds and the remaining requests are rejected without duplicate allocation. |
| TC-021 | Appointment number uniqueness | Create multiple appointments within the same session. | Every appointment receives a unique appointment number. |
| TC-022 | Appointment number non-reuse | Cancel an appointment and attempt to allocate its previous appointment number to another booking. | The cancelled appointment number is not reused. |
| TC-023 | Cancellation window validation | Attempt to cancel an appointment inside the restricted cancellation period. | Cancellation is rejected according to the configured cancellation policy. |
| TC-024 | Valid appointment cancellation | Cancel an appointment within the permitted cancellation period. | Appointment status changes to the appropriate cancelled state. |
| TC-025 | Appointment status transitions | Attempt valid and invalid appointment status changes. | Valid transitions succeed and invalid transitions are rejected. |

### 5.4. Encryption and Database Security Testing

| Test ID | Test Scenario | Test Procedure | Expected Result |
|---|---|---|---|
| TC-026 | Sensitive data encryption | Register a patient and save sensitive information. Inspect the stored database values. | Protected information is stored encrypted rather than as plaintext. |
| TC-027 | Encryption and decryption | Save encrypted consultation information and retrieve it through an authorized application operation. | Authorized users receive the correct decrypted information. |
| TC-028 | Unauthorized decryption prevention | Attempt to retrieve protected medical information without the required authorization. | Access is denied and sensitive information is not disclosed. |
| TC-029 | HMAC-based patient lookup | Search for a patient using the correct identity information. | The correct patient is located using the configured HMAC lookup mechanism. |
| TC-030 | HMAC lookup consistency | Submit the same normalized identity information multiple times. | The same lookup hash is generated using the same secret key and normalization rules. |

### 5.5. WebSocket and Real-Time Communication Testing

| Test ID | Test Scenario | Test Procedure | Expected Result |
|---|---|---|---|
| TC-031 | WebSocket subscription authorization | Attempt to subscribe to a protected WebSocket destination using an unauthorized account. | Subscription is rejected or access is denied. |
| TC-032 | Private patient-doctor chat | Send a chat message between an authorized patient and their assigned doctor. | Message is delivered only to authorized participants. |
| TC-033 | Unauthorized private chat access | Attempt to read another patient's private consultation messages. | Unauthorized access is prevented. |
| TC-034 | Real-time notification delivery | Trigger an appointment-related notification. | The intended user receives the notification through the configured communication mechanism. |
| TC-035 | Notification read status | Open a notification and mark it as read. | Notification read status is updated correctly and persists after refresh. |

### 5.6. Caching and Deployment Testing

| Test ID | Test Scenario | Test Procedure | Expected Result |
|---|---|---|---|
| TC-036 | Cache consistency | Retrieve cached information, update the underlying record, and retrieve it again. | Updated information is returned without serving stale data beyond the configured cache policy. |
| TC-037 | Cache authorization isolation | Access cached user-specific information using two different accounts. | One user's private information is never exposed to another user. |
| TC-038 | Backend deployment health | Deploy the Spring Boot application and access its configured health endpoint. | Application reports a healthy status. |
| TC-039 | Database connectivity | Start the backend and verify its PostgreSQL connection. | Database connection succeeds and database-dependent operations work correctly. |
| TC-040 | Frontend deployment health | Open the deployed Next.js application. | Application loads successfully and its main pages are accessible. |
| TC-041 | Backend API integration | Submit frontend requests to the deployed backend APIs. | Frontend and backend communicate successfully over the configured connection. |

## 6. Test Execution Summary

The following table is used to record the execution results.

| Test Category | Number of Test Cases |
|---|---:|
| Authentication and Registration | 6 |
| Role-Based Access Control and Ownership | 9 |
| Session and Appointment Management | 10 |
| Encryption and Database Security | 5 |
| WebSocket and Real-Time Communication | 5 |
| Caching and Deployment | 6 |
| **Total** | **41** |

## 7. Test Execution Status

Each test case should be executed and its result recorded.

| Status | Meaning |
|---|---|
| Not Run | Testing has not started. |
| Pass | Actual result matches expected result. |
| Fail | Actual result does not match expected result. |
| Blocked | Testing cannot continue because of a dependency or issue. |

The following information should be recorded during testing:

- Test Case ID
- Execution Date
- Tester Name
- Actual Result
- Execution Status
- Defect or Issue Reference

## 8. Defect Management

When a test case fails, the identified issue should be documented and tracked.

Each defect report should include:

- Defect ID
- Related Test Case ID
- Issue Description
- Steps to Reproduce
- Expected Result
- Actual Result
- Severity
- Priority
- Defect Status

Defects should be corrected and the affected test cases should be executed again.

## 9. Entry Criteria

Testing can begin when:

- Frontend and backend components are available.
- PostgreSQL database is configured.
- Required database migrations have been applied.
- Authentication and authorization mechanisms are implemented.
- Required test accounts and test data are prepared.
- The testing environment is operational.

## 10. Exit Criteria

Testing can be considered complete when:

- All 41 planned test cases have been executed.
- Critical security and data-integrity tests have passed.
- No unresolved critical defects remain.
- Failed test cases have been investigated and retested.
- Application deployment health has been verified.
- Test execution results have been documented.

## 11. Conclusion

This test plan provides a structured approach to verifying the MediChannel Hospital Channeling and Online Consultation Management System.

The 41 test cases cover functional requirements, authentication, authorization, appointment scheduling, medical-data protection, database security, real-time communication, caching, and deployment.

Executing these tests helps identify defects, prevent unauthorized access, maintain data integrity, and improve the reliability and security of the MediChannel application.
