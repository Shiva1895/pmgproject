# System Architecture — Smart Task and Project Management System

## 1. Architectural Overview

The **Smart Task and Project Management System** is designed as an enterprise multi-tier web application following **Clean Modular Monolith** principles on the backend and a **Feature-Sliced React + TypeScript SPA** on the frontend.

```mermaid
flowchart TB
    subgraph Client["Client Layer (Browser)"]
        UI["React 19 + TypeScript + Vite\nTailwind CSS + Shadcn/UI"]
        RQ["TanStack Query (Server State)"]
        WSClient["STOMP / WebSocket Client"]
    end

    subgraph Edge["Gateway / Reverse Proxy (Docker Compose)"]
        Nginx["Nginx / Static + API Proxy"]
    end

    subgraph Backend["Backend Layer (Spring Boot 3.x / Java 21 Target)"]
        Sec["Spring Security 6 + JWT Filter\nRBAC + Object-Level Guards"]
        Ctrl["REST Controllers (/api/v1/*)\n& WebSocket Broker (/ws)"]
        Svc["Domain Services\n(Auth, Org, Project, Task, Collab, AI, Analytics)"]
        Repo["Spring Data JPA / Hibernate"]
        Sched["Scheduled Jobs\n(Overdue Alerts, Deadline Reminders)"]
    end

    subgraph Data["Persistence & External Services"]
        PG[("PostgreSQL 16\nFlyway Migrations")]
        FS["Local / Volume File Storage\n(Avatars, Attachments, Arch Docs)"]
        AI["Configurable AI Provider\n(OpenAI / Gemini via Backend Env + Fallback)"]
    end

    UI --> RQ --> Nginx --> Sec --> Ctrl --> Svc --> Repo --> PG
    WSClient <--> Nginx <--> Ctrl
    Svc --> FS
    Svc --> AI
    Sched --> Svc
```

## 2. Technology Stack & Environment Notes

### 2.1 Workspace Tooling Audit (Observed)
- **Git**: `2.56.1.windows.2` (Repository initialized at `Smart-Task-and-Project-Management-System`, remote `origin` configured on `main`).
- **Java**: OpenJDK 27 (`C:\Users\shiva\.jdks\openjdk-27`). Maven `pom.xml` will target `<maven.compiler.release>21</maven.compiler.release>` and Spring Boot `3.4.x` (verified compatible with JDK 21+ bytecode targets; JDK 27 compatibility for annotation processors/Lombok/ByteBuddy will be verified during Phase 3 setup).
- **Maven**: `3.9.11` (`C:\Users\shiva\tools\apache-maven-3.9.11`). We will also include Maven Wrapper (`mvnw` / `mvnw.cmd`) in `backend/` for reproducible builds.
- **Node.js / npm**: Node `v26.13.0`, npm `11.20.0`.
- **PostgreSQL / Docker**: Not detected in the sandboxed PATH; Phase 3 & Phase 9 will verify local/containerized PostgreSQL (`docker-compose.yml` provides PostgreSQL 16, Backend, and Frontend containers, with Spring Boot `test` profile supporting H2/PostgreSQL mode or Testcontainers).

### 2.2 Frontend Architecture (`frontend/`)
- **Core**: React, TypeScript, Vite, React Router v6/v7.
- **Styling & Components**: Tailwind CSS, Shadcn/UI primitives, Lucide Icons, Light/Dark theme provider.
- **State & Data**: TanStack Query for server caching/optimistic updates (especially Kanban drag-and-drop), React Context for Auth/Theme/WebSocket notifications.
- **Forms & Validation**: React Hook Form + Zod schemas mirroring backend DTO constraints.
- **Visualizations & Interaction**: Recharts (analytics), `@dnd-kit/core` & `@dnd-kit/sortable` (Kanban drag-and-drop).

### 2.3 Backend Architecture (`backend/`)
Modular package structure under `com.smarttask`:
- `config`: OpenAPI/Swagger, CORS, WebSocket STOMP configuration, Async/Scheduling, Jackson, Storage properties.
- `security`: `JwtTokenProvider`, `JwtAuthenticationFilter`, `CustomUserDetailsService`, `PermissionEvaluator` / `@PreAuthorize` object-level authorization service (`AccessControlService`), rate-limiting filter (`Bucket4j` or token-bucket filter on auth/AI endpoints).
- `auth`: Registration, email verification, login, refresh token rotation, logout revocation, password reset/change flow, login history, session management, profile management.
- `users`: User CRUD, role assignment, activation/suspension, designation/department/skills, avatar upload.
- `teams`: Departments (7 core departments seeded + custom department CRUD + department head assignment), teams, team leader assignment, member management, workload calculation.
- `projects`: Client requests, CEO review, PM & multiple TA assignment, projects (objectives, category, tech stack, optional budget), milestones, project discussions, architecture & client-visible documents, approval workflow transitions.
- `tasks`: Tasks, multi-assignees, subtasks, dependencies (with cycle detection), attachments, comments, time entries, Kanban order/status persistence, overdue detector.
- `notifications`: Real-time STOMP WebSocket push + persisted `notifications` table, unread counts, mark-all-read, announcements.
- `calendar`: Unified calendar aggregation (task deadlines, milestones, meetings) + meeting CRUD.
- `analytics`: Real-time SQL/JPA aggregations for organization, project, team, and individual KPIs.
- `reports`: Server-side PDF (OpenPDF / iText-compatible Apache/LGPL open library like OpenPDF) and CSV export endpoints.
- `ai`: `AiProvider` interface with configurable provider (`openai`, `gemini`, or `disabled`), strict prompt-grounding from live PostgreSQL records, response tagging (`aiGenerated: true`), and deterministic rule-based fallback when API keys are absent or external calls fail.
- `common`: `ApiResponse<T>` envelope, `PageResponse<T>`, `GlobalExceptionHandler`, audit logging (`ActivityLogService`), file upload validation utility.

## 3. Role-Based Access Control (RBAC) & Object-Level Security

Every endpoint enforces **both**:
1. **Role/Permission check** (`@PreAuthorize("hasAuthority('...')")`)
2. **Object-level ownership/membership check** (`AccessControlService`) so users cannot access or mutate resources outside their assigned organization scope.

| Capability | CEO | PM | TA | Team Lead | Team Member | Client |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Org-wide Dashboard & All Projects | Full | Assigned | Assigned | Team Scope | Assigned | Own Requests/Projects |
| Review & Approve Client Requests | Yes | Discuss | Discuss | No | No | Submit / View Own |
| Create / Archive / Delete Projects | Yes | Update Assigned | No | No | No | No |
| Assign PM & TA to Projects | Yes | No | No | No | No | No |
| Manage Departments & Teams | Yes | Assign to Project | Coordinate | Manage Assigned | View | No |
| Create Milestones & Tasks | Yes | Yes | Tech Review/Tasks | Distribute/Create | No | No |
| Upload Architecture Docs & Tech Approval | View | View | Yes | View | View | View Deliverables |
| Update Task Status / Progress / Time | Yes | Yes | Tech Tasks | Review & Update | Own Tasks | No |
| Review Submitted Tasks | Yes | Yes | Technical Tasks | Team Tasks | No | Review Deliverables |
| Approve Project Completion | Final Approval | Submit/Review | Tech Sign-off | No | No | Feedback |
| Manage Users / Roles / Activation | Yes | No | No | No | No | No |
| Export PDF / CSV Reports | Org & All | Assigned Projects | Assigned Projects | Team Reports | Personal Stats | Project Progress |

## 4. End-to-End Business Workflow State Machine

```mermaid
stateDiagram-v2
    [*] --> CLIENT_REQUEST_SUBMITTED: Step 1 - Client submits request
    CLIENT_REQUEST_SUBMITTED --> UNDER_CEO_REVIEW: Step 2 - CEO reviews
    UNDER_CEO_REVIEW --> DISCUSSION_IN_PROGRESS: Step 3 - CEO discusses with PM & TA
    DISCUSSION_IN_PROGRESS --> PROJECT_PLANNING: Step 4 - CEO assigns PM & TA (Project created)
    PROJECT_PLANNING --> IN_PROGRESS: Step 5-7 - Teams, Milestones, Tasks distributed
    IN_PROGRESS --> TEAM_LEAD_REVIEW: Step 8-9 - Tasks completed & reviewed by Team Lead
    TEAM_LEAD_REVIEW --> UNDER_REVIEW: Step 10 - PM & TA review deliverables
    UNDER_REVIEW --> COMPLETED: Step 11-12 - CEO approves completion & reports generated
```

All transitions are validated on the backend:
- Only `CLIENT` (or `CEO` on behalf) creates `client_requests`.
- Only `CEO` transitions a request to approved and creates/assigns `project_manager_id` and `technical_architect_id`.
- Only `TEAM_LEADER` (of the task's team), `PROJECT_MANAGER`, or `CEO` can approve a submitted task from `IN_REVIEW` to `COMPLETED`.
- Only `TECHNICAL_ARCHITECT` can grant technical deliverable sign-off (`TA_APPROVED`).
- Only `CEO` can grant final project completion approval (`CEO_APPROVED`), transitioning project status from `UNDER_REVIEW` to `COMPLETED` (after PM & TA sign-offs exist, or explicit CEO override with audit log).

## 5. AI Integration Architecture

- **Configuration**: `AI_PROVIDER` (`none` | `openai` | `gemini`), `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` stored exclusively in backend environment variables.
- **Zero-Exposure**: Frontend never sees API keys and calls `/api/v1/ai/*` endpoints only.
- **Database Grounding**: Before calling any LLM, the `AiContextBuilder` queries actual `Project`, `Task`, `TimeEntry`, `TeamMember`, and `ProjectMilestone` records from PostgreSQL.
- **Deterministic Fallback**: If `AI_API_KEY` is unset or an external call times out/errors, `AiFallbackService` computes structured, clearly labeled (`mode: "FALLBACK_HEURISTIC"`, `aiConfigured: false`) recommendations using real DB metrics (overdue counts, blocked chains, workload ratios, deadline proximity), ensuring zero crashes and honest setup state indication.
- **Guardrails**: AI endpoints are strictly read/suggestive (or draft-creating upon explicit user confirmation via standard validated service endpoints). AI never alters permissions, statuses, or approvals automatically.

## 6. Security Architecture

- **Passwords**: BCrypt (`strength = 12`).
- **JWT**: Short-lived Access Token (15 min) + opaque/hashed Refresh Token persisted in `refresh_tokens` with rotation & revocation on logout/password reset.
- **Input & File Security**: Jakarta Bean Validation (`@Valid`) on all DTOs; parameterized JPA/JPQL queries; strict MIME/magic-byte & extension whitelist (`pdf`, `png`, `jpg`, `jpeg`, `docx`, `xlsx`, `md`, `txt`, `zip`) and max size enforcement (`10MB` tasks, `2MB` avatars), stored with UUID filenames outside webroot.
- **Rate Limiting & Audit**: Auth (`/login`, `/forgot-password`, `/register`) and AI endpoints rate-limited per IP/user; critical state changes written to `activity_logs` inside the same database transaction.
