# Security Architecture & Role Permission Matrix

## 1. Security Layers

1. **Transport & CORS**: Strict origin allowlist via `CORS_ALLOWED_ORIGINS` environment variable; `Authorization`, `Content-Type`, and `X-Requested-With` headers permitted; credentials enabled only for explicit origins.
2. **Authentication**:
   - Password hashing via **BCrypt** (`strength = 12`).
   - Short-lived stateless **JWT Access Token** (15 minutes, HS256/HS512 with >= 256-bit `JWT_SECRET` from env).
   - Long-lived **Refresh Token** (7 days) stored as SHA-256 hash in `refresh_tokens`, linked to `user_sessions`, with **single-use rotation** and automatic family revocation on reuse detection.
   - Email verification tokens (`email_verification_tokens`) and single-use password reset tokens (`password_reset_tokens`) hashed at rest.
   - `login_history` records every login attempt (`success`, `ip_address`, `user_agent`, `failure_reason`).
3. **Authorization (Dual Enforcement)**:
   - **RBAC (`@PreAuthorize`)**: Every controller method validates role/permission authorities loaded from `roles` + `role_permissions`.
   - **Object-Level Access Control (`AccessControlService`)**: Validates project membership (`project_members`, `project_manager_id`, `technical_architect_id`, `client_id`), team leadership (`teams.team_leader_id`), and resource ownership (`time_entries.user_id`, `task_assignees`).
4. **Input, File & Rate Security**:
   - Jakarta Bean Validation (`@Valid`) on all request DTOs.
   - Parameterized JPA/JPQL queries only (SQL injection prevention).
   - File upload validation: max `10 MB` (task/project docs) and `2 MB` (avatars), strict MIME + extension allowlist (`pdf`, `png`, `jpg`, `jpeg`, `webp`, `docx`, `xlsx`, `txt`, `md`, `zip`), UUID-generated storage filenames outside webroot.
   - Rate limiting on `/api/v1/auth/**` and `/api/v1/ai/**` endpoints.
   - Centralized `GlobalExceptionHandler` returning sanitized error responses (zero stack traces or internal SQL details leaked).

## 2. Complete Role-Permission Matrix

| Permission Code | Module | CEO | PM | TA | Team Leader | Team Member | Client |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `ORG_DASHBOARD_VIEW` | Analytics | Yes | No | No | No | No | No |
| `USER_CREATE` / `USER_UPDATE` / `USER_SUSPEND` | Users | Yes | No | No | No | No | No |
| `ROLE_ASSIGN` / `PERMISSION_MANAGE` | Roles | Yes | No | No | No | No | No |
| `AUDIT_LOG_VIEW` | Audit | Yes | No | No | No | No | No |
| `SYSTEM_CONFIG_MANAGE` | Settings | Yes | No | No | No | No | No |
| `DEPARTMENT_MANAGE` | Departments | Yes | View | View | View | View | No |
| `TEAM_CREATE` / `TEAM_MANAGE` | Teams | Yes | Assign to Proj | View | Manage Own | View Own | No |
| `CLIENT_REQUEST_CREATE` | Client Requests | Yes | No | No | No | No | Yes |
| `CLIENT_REQUEST_REVIEW` | Client Requests | Yes | Comment | Comment | No | No | View Own |
| `PROJECT_CREATE` / `PROJECT_ARCHIVE` / `PROJECT_DELETE` | Projects | Yes | No | No | No | No | No |
| `PROJECT_ASSIGN_LEADERSHIP` | Projects | Yes | No | No | No | No | No |
| `PROJECT_UPDATE_ASSIGNED` | Projects | Yes | Assigned | Tech Scope | No | No | No |
| `PROJECT_VIEW_ALL` | Projects | Yes | No | No | No | No | No |
| `PROJECT_VIEW_ASSIGNED` | Projects | Yes | Yes | Yes | Yes | Yes | Yes |
| `PROJECT_APPROVE_COMPLETION` | Approvals | Yes | Submit | Tech Sign-off | No | No | Feedback |
| `MILESTONE_MANAGE` | Milestones | Yes | Assigned | Review | View | View | Approved Only |
| `MILESTONE_APPROVE` | Milestones | Yes | Yes | Tech Milestones | No | No | Feedback |
| `DOC_ARCH_UPLOAD` | Collaboration | View | View | Yes | View | View | Approved Only |
| `TASK_CREATE` / `TASK_DELETE` | Tasks | Yes | Assigned | Tech Tasks | Team Tasks | No | No |
| `TASK_ASSIGN` | Tasks | Yes | Assigned | Tech Tasks | Team Members | No | No |
| `TASK_UPDATE_PROGRESS` | Tasks | Yes | Assigned | Tech Tasks | Team Tasks | Own Tasks | No |
| `TASK_SUBMIT_REVIEW` | Tasks | Yes | Yes | Yes | Yes | Own Tasks | No |
| `TASK_APPROVE_REJECT` | Approvals | Yes | Assigned | Tech Tasks | Team Tasks | No | No |
| `TIME_LOG_OWN` | Time Tracking | Yes | Yes | Yes | Yes | Yes | No |
| `TIME_LOG_MODIFY_OTHERS` | Time Tracking | No* | No | No | No | No | No |
| `REPORT_EXPORT_ORG` | Reports | Yes | No | No | No | No | No |
| `REPORT_EXPORT_PROJECT` | Reports | Yes | Assigned | Assigned | Team Scope | Personal | Progress Summary |
| `AI_ASSISTANT_USE` | AI | Yes | Yes | Yes | Yes | Task Scope | No |

*\*Time entries belong strictly to the authoring employee (`user_id == currentUser.id`); managers can view aggregated summaries but cannot alter another employee's logged hours.*
