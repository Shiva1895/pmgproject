# System Diagrams — Smart Task and Project Management System

## 1. Use Case Diagram

```mermaid
flowchart LR
    CEO(["CEO / Super Admin"])
    PM(["Project Manager"])
    TA(["Technical Architect"])
    TL(["Team Leader"])
    TM(["Team Member"])
    CL(["Client"])

    subgraph Platform["Smart Task and Project Management System"]
        UC1["Manage Users, Roles & Departments"]
        UC2["Submit & Track Client Requests"]
        UC3["Approve Requests & Assign PM/TA"]
        UC4["Manage Projects, Milestones & Teams"]
        UC5["Upload Architecture Docs & Review Tech"]
        UC6["Create, Assign & Move Tasks (Kanban/List)"]
        UC7["Execute Tasks, Log Time & Submit Work"]
        UC8["Review & Approve Deliverables"]
        UC9["Collaborate (Comments, Files, WebSocket)"]
        UC10["AI Planning, Breakdown & Risk Insights"]
        UC11["Analytics & PDF/CSV Reporting"]
    end

    CEO --> UC1
    CEO --> UC3
    CEO --> UC4
    CEO --> UC8
    CEO --> UC10
    CEO --> UC11

    PM --> UC4
    PM --> UC6
    PM --> UC8
    PM --> UC9
    PM --> UC10
    PM --> UC11

    TA --> UC5
    TA --> UC6
    TA --> UC8
    TA --> UC9
    TA --> UC10

    TL --> UC6
    TL --> UC8
    TL --> UC9
    TL --> UC11

    TM --> UC7
    TM --> UC9
    TM --> UC10

    CL --> UC2
    CL --> UC8
    CL --> UC9
```

## 2. Data Flow Diagram (Level 1)

```mermaid
flowchart LR
    User(["Authenticated User"]) -->|"1. REST Requests + JWT"| Auth["Security & RBAC Filter"]
    Auth -->|"2. Authorized Commands"| Core["Core Domain Services\n(Org, Project, Task, Time)"]
    Auth -->|"3. AI Query"| AISvc["AI Service + Context Builder"]
    Core <-->|"4. JPA Transactions"| DB[("PostgreSQL 16")]
    Core -->|"5. Validated Uploads"| Store["File Storage"]
    Core -->|"6. Domain Events"| Notif["Notification & WS Broker"]
    Notif -->|"7. Live Push"| User
    AISvc -->|"8. DB Context Read"| DB
    AISvc -->|"9. Optional Prompt"| LLM["External AI API\n(or Fallback Heuristics)"]
    DB -->|"10. Aggregations"| Reports["Analytics & PDF/CSV Engine"]
    Reports -->|"11. Charts / Exports"| User
```

## 3. Core Domain Class Diagram

```mermaid
classDiagram
    class User {
        +Long id
        +String email
        +String designation
        +Boolean isActive
        +Boolean isSuspended
    }
    class Role {
        +Long id
        +RoleName name
    }
    class Department {
        +Long id
        +String code
        +String name
    }
    class Team {
        +Long id
        +String name
    }
    class Project {
        +Long id
        +String projectKey
        +ProjectStatus status
        +Priority priority
        +Integer progressPercentage
    }
    class ProjectMilestone {
        +Long id
        +String title
        +LocalDate dueDate
        +MilestoneStatus status
    }
    class Task {
        +Long id
        +String taskKey
        +TaskStatus status
        +Priority priority
        +BigDecimal estimatedHours
        +BigDecimal actualHours
    }
    class TimeEntry {
        +Long id
        +BigDecimal hoursLogged
        +LocalDate workDate
    }

    User "1" --> "*" Role : via user_roles
    Department "1" --> "*" Team
    Team "1" --> "*" User : via team_members
    Project "1" --> "*" ProjectMilestone
    Project "1" --> "*" Task
    ProjectMilestone "0..1" --> "*" Task
    Task "1" --> "*" TimeEntry
    User "1" --> "*" TimeEntry
```

## 4. Key Sequence Diagrams

### 4.1 JWT Authentication & Refresh Token Rotation

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React SPA
    participant BE as Spring Security / AuthController
    participant DB as PostgreSQL

    U->>FE: Submit email & password
    FE->>BE: POST /api/v1/auth/login
    BE->>DB: Verify BCrypt hash & active/non-suspended status
    BE->>DB: Persist hashed refresh token & user_session + login_history
    BE-->>FE: 200 OK { accessToken, refreshToken, user }
    FE->>BE: API Request with Bearer accessToken
    BE-->>FE: 401 Unauthorized (token expired)
    FE->>BE: POST /api/v1/auth/refresh { refreshToken }
    BE->>DB: Validate & revoke old token, issue rotated token
    BE-->>FE: 200 OK { newAccessToken, newRefreshToken }
```

### 4.2 End-to-End Project Lifecycle & Approval Flow

```mermaid
sequenceDiagram
    actor C as Client
    actor CEO as CEO
    actor PM as Project Manager
    actor TA as Technical Architect
    actor TL as Team Leader
    actor Dev as Team Member
    participant BE as Backend Workflow Engine

    C->>BE: Submit Client Request
    CEO->>BE: Review & Approve Request + Assign PM & TA(s)
    BE-->>PM: WebSocket Notification (Project Assigned)
    BE-->>TA: WebSocket Notification (Architecture Scope)
    TA->>BE: Upload Architecture Docs
    PM->>BE: Create Milestones & Tasks
    TL->>BE: Distribute Tasks to Team Members
    Dev->>BE: Work, Log Time, Submit Task (IN_REVIEW)
    TL->>BE: Review & Approve Task
    PM->>BE: Review Deliverables
    TA->>BE: Sign off Technical Deliverables
    CEO->>BE: Approve Final Project Completion (COMPLETED)
    BE-->>C: Notify Project Completed & Unlock Final Reports
```

### 4.3 Grounded AI Request & Deterministic Fallback

```mermaid
sequenceDiagram
    actor U as Authorized User
    participant FE as AI Assistant UI
    participant AI as AiController / AiService
    participant DB as PostgreSQL
    participant LLM as Configured AI Provider

    U->>FE: Request Project Risk & Priority Insights
    FE->>AI: GET /api/v1/ai/risks?projectId=12
    AI->>DB: Query live tasks, overdue items, blockers & team workload
    alt AI_PROVIDER configured & reachable
        AI->>LLM: Send anonymized structured DB metrics
        LLM-->>AI: Structured JSON insights
        AI-->>FE: 200 OK { aiGenerated: true, fallback: false, data }
    else API key missing or provider fails
        AI->>AI: Run deterministic AiFallbackService heuristics on DB metrics
        AI-->>FE: 200 OK { aiGenerated: false, fallback: true, setupRequired: true, data }
    end
```
