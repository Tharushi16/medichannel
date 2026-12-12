# MediChannel – System Architecture

## 1. System Architecture

MediChannel follows a **three-tier system architecture** consisting of the Presentation Layer, Application Layer, and Data Layer.

The architecture separates user interfaces, business logic, and database operations to improve maintainability, security, scalability, and efficient communication between system components.

### 1.1. User Layer

The User Layer represents the different types of users who interact with the MediChannel system.

The system supports five user roles:

- Customer / Patient
- Manager
- Guest
- Doctor
- Administrator

Each user accesses the system according to their assigned role and permissions. The system provides role-specific functionality and interfaces to support the different activities of each user.

### 1.2. Presentation Layer – Next.js

The Presentation Layer is developed using **Next.js**. It provides the web application interface and handles user interactions.

The frontend includes separate user interfaces for different roles, including:

- Doctor Dashboard
- Public Pages
- Patient Dashboard
- Manager Dashboard
- Admin Dashboard

The Presentation Layer also includes:

- Authentication and route handlers for managing user access and navigation.
- API Communication Helper for handling communication between the frontend and backend.
- Role-specific pages and components for different system users.

The frontend communicates with the backend through:

- **HTTPS / REST API:** Handles standard application requests and responses.
- **WebSocket Connections:** Supports real-time features such as private chat and live notifications.

### 1.3. Application Layer – Spring Boot

The Application Layer is developed using **Spring Boot**. It handles the main business logic, request processing, security, and communication with the database.

#### 1.3.1. Security Layer

The Security Layer protects the system and controls access to application resources.

It includes:

- JWT Authentication
- Role-Based Access Control (RBAC)
- Ownership and Permission Checks

These mechanisms ensure that users can access only the resources and functions permitted by their assigned roles and ownership rights.

#### 1.3.2. Service Layer

The Service Layer contains the main business logic of the application.

It includes the following services:

- User Service
- Doctor & Session Service
- Management & Reports Service
- Appointment & Booking Service
- Consultation & Chat Service
- Notification Service

Each service handles its relevant application operations and business rules.

#### 1.3.3. Data Access and Supporting Services

The JPA Repository Layer manages database operations using **Spring Data JPA**.

The application also includes supporting components for:

- Queue Updates
- Private Chat
- Live Notifications
- Encryption Service
- Audit Logging

These components support real-time communication, data protection, queue management, and activity tracking.

#### 1.3.4. Controller Layer

The Controller Layer manages incoming requests and connects the frontend with the application services.

It includes:

- REST API Controllers
- WebSocket / STOMP Controllers

REST API Controllers handle standard HTTP requests, while WebSocket / STOMP Controllers support real-time communication between connected users.

### 1.4. Data Layer – PostgreSQL

The Data Layer uses **PostgreSQL** as the relational database management system. It stores and manages the information required by the MediChannel application.

The database contains the following main data areas:

- Rooms & Sessions
- Users & Patients
- Notifications & Feedback
- Notices & Audit Logs
- Doctors & Specializations
- Appointments
- Consultations & Chat Messages

The application accesses database records through the JPA Repository Layer.

This separation helps maintain organized data access, enforce data consistency, and support reliable application operations.

---

## 2. Overall Architecture Diagram

The following diagram illustrates the communication flow between the three architectural layers.

```mermaid
flowchart TB
    U["USER LAYER<br/>Patient | Guest | Doctor<br/>Manager | Administrator"]

    subgraph P["PRESENTATION LAYER – Next.js"]
        UI["Role-Based User Interfaces<br/>Public Pages | Patient Dashboard<br/>Doctor Dashboard | Manager Dashboard<br/>Admin Dashboard"]
        AUTH["Authentication & Route Handlers"]
        API["API Communication Helper"]
    end

    subgraph A["APPLICATION LAYER – Spring Boot"]
        C["Controller Layer<br/>REST API | WebSocket / STOMP"]
        S["Security Layer<br/>JWT | RBAC | Ownership Checks"]
        SV["Service Layer<br/>User | Doctor & Session<br/>Appointment & Booking<br/>Consultation & Chat<br/>Management & Reports<br/>Notifications"]
        SUP["Supporting Services<br/>Encryption | Audit Logging<br/>Queue Updates | Live Notifications"]
        JPA["JPA Repository Layer<br/>Spring Data JPA"]
    end

    subgraph D["DATA LAYER – PostgreSQL"]
        DB[("PostgreSQL Database<br/>Users & Patients<br/>Doctors & Specializations<br/>Appointments<br/>Rooms & Sessions<br/>Consultations & Chat Messages<br/>Notifications & Feedback<br/>Notices & Audit Logs")]
    end

    U --> UI
    UI --> AUTH
    AUTH --> API
    API <-->|"HTTPS / REST"| C
    API <-->|"WebSocket"| C
    C --> S
    S --> SV
    SV --> SUP
    SV --> JPA
    SUP --> JPA
    JPA <-->|"Database Operations"| DB
```

## 3. Technology Stack

| Architectural Component | Technology |
|---|---|
| Frontend / Presentation Layer | Next.js |
| Backend / Application Layer | Spring Boot |
| Programming Language | JavaScript / Java |
| Database Management System | PostgreSQL |
| ORM / Database Access | Spring Data JPA |
| Authentication | JWT |
| Authorization | Role-Based Access Control (RBAC) |
| API Communication | HTTPS / REST |
| Real-Time Communication | WebSocket / STOMP |
| Data Protection | Encryption Service |
| Activity Tracking | Audit Logging |

## 4. Architecture Summary

The MediChannel three-tier architecture provides a structured approach to developing and maintaining a hospital channeling and online consultation management system.

Each layer has a clearly defined responsibility:

1. **User Layer:** Represents the different categories of users interacting with the system.
2. **Presentation Layer:** Provides user interfaces and handles frontend interactions using Next.js.
3. **Application Layer:** Processes business logic, security, API requests, and application services using Spring Boot.
4. **Data Layer:** Stores and manages application information using PostgreSQL.

The separation of these components improves maintainability, security, data consistency, and communication between different parts of the MediChannel system.