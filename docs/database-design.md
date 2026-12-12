# Database Design — Smart Task and Project Management System

## 1. Design Principles

- **Engine**: PostgreSQL 16 (normalized to 3NF).
- **Migrations**: Managed exclusively via **Flyway** (`database/migrations/` mapped to Spring Boot `classpath:db/migration`).
- **Keys & Auditing**: `BIGINT GENERATED ALWAYS AS IDENTITY` (or `BIGSERIAL`) primary keys; `created_at` and `updated_at` (`TIMESTAMPTZ`) on mutable tables; `ON DELETE` referential integrity rules explicitly defined.
- **Indexing**: B-tree indexes on foreign keys, status/priority filter columns, deadline timestamps, email/username unique keys, and composite indexes for hot queries (e.g., `(project_id, status)`, `(recipient_id, is_read, created_at)`).

## 2. Core 24 Tables (Plus Normalized Supporting Tables)

### A. Identity, Security & RBAC
1. **`users`**
   - `id` (PK), `email` (UNIQUE, NOT NULL), `username` (UNIQUE, NOT NULL), `password_hash` (NOT NULL), `first_name`, `last_name`, `phone`, `designation`, `department_id` (FK -> `departments.id` ON DELETE SET NULL), `skills` (JSONB / TEXT[]), `avatar_url`, `is_active` (BOOLEAN DEFAULT TRUE), `is_suspended` (BOOLEAN DEFAULT FALSE), `suspended_reason`, `email_verified` (BOOLEAN DEFAULT FALSE), `last_login_at`, `created_at`, `updated_at`.
   - Indexes: `idx_users_email`, `idx_users_is_active`, `idx_users_department_id`.
2. **`roles`**
   - `id` (PK), `name` (UNIQUE: `CEO`, `PROJECT_MANAGER`, `TECHNICAL_ARCHITECT`, `TEAM_LEADER`, `TEAM_MEMBER`, `CLIENT`), `display_name`, `description`, `created_at`, `updated_at`.
3. **`permissions`**
   - `id` (PK), `code` (UNIQUE, e.g., `PROJECT_CREATE`, `TASK_APPROVE`, `USER_MANAGE`), `module`, `description`, `created_at`.
4. **`user_roles`**
   - `id` (PK), `user_id` (FK -> `users.id` ON DELETE CASCADE), `role_id` (FK -> `roles.id` ON DELETE CASCADE), `assigned_by` (FK -> `users.id`), `assigned_at`.
   - Constraint: `UNIQUE (user_id, role_id)`.
   - *Supporting 3NF table*: **`role_permissions`** (`id` PK, `role_id` FK, `permission_id` FK, `UNIQUE(role_id, permission_id)`).
24. **`refresh_tokens`**
   - `id` (PK), `user_id` (FK -> `users.id` ON DELETE CASCADE), `token_hash` (UNIQUE, NOT NULL), `expires_at` (NOT NULL), `revoked` (BOOLEAN DEFAULT FALSE), `revoked_at`, `replaced_by_token_hash`, `user_agent`, `ip_address`, `created_at`.
   - Indexes: `idx_refresh_tokens_user_id`, `idx_refresh_tokens_expires_at`.
- *Supporting security tables*:
  - **`user_sessions`** (`id` PK, `user_id` FK, `session_token_id` UNIQUE, `device_info`, `ip_address`, `last_active_at`, `revoked_at`, `created_at`).
  - **`password_reset_tokens`** (`id` PK, `user_id` FK, `token_hash` UNIQUE, `expires_at`, `used_at`, `created_at`).
  - **`email_verification_tokens`** (`id` PK, `user_id` FK, `token_hash` UNIQUE, `expires_at`, `verified_at`, `created_at`).
  - **`login_history`** (`id` PK, `user_id` FK NULLABLE, `email_attempted`, `ip_address`, `user_agent`, `success` BOOLEAN, `failure_reason`, `created_at`).

### B. Organization & Teams
5. **`departments`**
   - `id` (PK), `code` (UNIQUE), `name` (UNIQUE), `description`, `head_user_id` (FK -> `users.id` ON DELETE SET NULL), `created_at`, `updated_at`.
   - Seeded with 7 default departments: `Frontend Development`, `Backend Development`, `Database Management`, `UI/UX Design`, `Quality Assurance`, `DevOps`, `Project Management` (plus custom departments created by admins).
6. **`teams`**
   - `id` (PK), `department_id` (FK -> `departments.id` ON DELETE RESTRICT), `name`, `description`, `team_leader_id` (FK -> `users.id` ON DELETE SET NULL), `is_active` (BOOLEAN DEFAULT TRUE), `created_at`, `updated_at`.
   - Constraint: `UNIQUE (department_id, name)`.
   - Indexes: `idx_teams_department_id`, `idx_teams_leader_id`.
7. **`team_members`**
   - `id` (PK), `team_id` (FK -> `teams.id` ON DELETE CASCADE), `user_id` (FK -> `users.id` ON DELETE CASCADE), `member_role` (`LEADER` | `MEMBER`), `weekly_capacity_hours` (NUMERIC(5,2) DEFAULT 40.00), `joined_at`, `created_at`, `updated_at`.
   - Constraint: `UNIQUE (team_id, user_id)`.
   - Indexes: `idx_team_members_user_id`.

### C. Client Requests, Projects & Milestones
22. **`client_requests`**
   - `id` (PK), `request_code` (UNIQUE, e.g., `REQ-2026-001`), `client_id` (FK -> `users.id`), `title`, `description`, `business_goals`, `expected_budget`, `desired_deadline`, `priority` (`LOW`|`MEDIUM`|`HIGH`|`CRITICAL`), `status` (`SUBMITTED`|`UNDER_CEO_REVIEW`|`DISCUSSION_IN_PROGRESS`|`APPROVED`|`REJECTED`|`CONVERTED_TO_PROJECT`), `reviewed_by_ceo_id` (FK -> `users.id`), `review_notes`, `converted_project_id` (FK -> `projects.id` NULLABLE), `created_at`, `updated_at`.
   - Indexes: `idx_client_requests_client_id`, `idx_client_requests_status`.
8. **`projects`**
   - `id` (PK), `project_key` (UNIQUE, e.g., `STPM-01`), `name`, `description`, `objectives`, `project_category`, `technology_stack` (JSONB / TEXT), `estimated_budget` (NUMERIC(12,2) NULLABLE), `client_id` (FK -> `users.id`), `client_request_id` (FK -> `client_requests.id` NULLABLE), `project_manager_id` (FK -> `users.id`), `technical_architect_id` (FK -> `users.id`, primary TA; additional TAs supported via `project_members` with `project_role = 'TA'`), `created_by` (FK -> `users.id`), `status` (`PLANNING`|`NOT_STARTED`|`IN_PROGRESS`|`ON_HOLD`|`UNDER_REVIEW`|`COMPLETED`|`CANCELLED`), `priority` (`LOW`|`MEDIUM`|`HIGH`|`CRITICAL`), `start_date`, `deadline`, `completed_at`, `progress_percentage` (INTEGER DEFAULT 0 CHECK 0..100), `is_archived` (BOOLEAN DEFAULT FALSE), `created_at`, `updated_at`.
   - Indexes: `idx_projects_status`, `idx_projects_pm_id`, `idx_projects_ta_id`, `idx_projects_client_id`, `idx_projects_deadline`.
9. **`project_members`**
   - `id` (PK), `project_id` (FK -> `projects.id` ON DELETE CASCADE), `user_id` (FK -> `users.id` ON DELETE CASCADE), `team_id` (FK -> `teams.id` ON DELETE SET NULL), `project_role` (`PM`|`TA`|`TEAM_LEADER`|`MEMBER`|`CLIENT_OBSERVER`), `joined_at`, `created_at`.
   - Constraint: `UNIQUE (project_id, user_id)`.
10. **`project_milestones`**
   - `id` (PK), `project_id` (FK -> `projects.id` ON DELETE CASCADE), `title`, `description`, `due_date`, `status` (`PENDING`|`IN_PROGRESS`|`COMPLETED`|`DELAYED`), `progress_percentage` (INTEGER DEFAULT 0), `created_by` (FK -> `users.id`), `completed_at`, `created_at`, `updated_at`.
   - Indexes: `idx_milestones_project_id`, `idx_milestones_due_date`.
23. **`project_approvals`**
   - `id` (PK), `project_id` (FK -> `projects.id` ON DELETE CASCADE), `stage` (`TEAM_LEAD_REVIEW`|`PM_TA_DELIVERABLE_REVIEW`|`CEO_COMPLETION_APPROVAL`), `approver_id` (FK -> `users.id`), `decision` (`PENDING`|`APPROVED`|`CHANGES_REQUESTED`|`REJECTED`), `remarks`, `decided_at`, `created_at`, `updated_at`.
   - Indexes: `idx_project_approvals_project_stage`.

### D. Smart Task Management
11. **`tasks`**
   - `id` (PK), `task_key` (UNIQUE, e.g., `STPM-01-T14`), `project_id` (FK -> `projects.id` ON DELETE CASCADE), `milestone_id` (FK -> `project_milestones.id` ON DELETE SET NULL), `team_id` (FK -> `teams.id` ON DELETE SET NULL), `title`, `description`, `status` (`BACKLOG`|`TODO`|`IN_PROGRESS`|`IN_REVIEW`|`BLOCKED`|`COMPLETED`), `priority` (`LOW`|`MEDIUM`|`HIGH`|`CRITICAL`), `progress_percentage` (INTEGER DEFAULT 0 CHECK 0..100), `estimated_hours` (NUMERIC(7,2)), `actual_hours` (NUMERIC(7,2) DEFAULT 0), `start_date` (`TIMESTAMPTZ`), `due_date` (`TIMESTAMPTZ`), `kanban_order` (INTEGER DEFAULT 0), `is_technical_task` (BOOLEAN DEFAULT FALSE), `created_by` (FK -> `users.id`), `reviewed_by` (FK -> `users.id`), `completed_at`, `created_at`, `updated_at`.
   - Indexes: `idx_tasks_project_status`, `idx_tasks_milestone_id`, `idx_tasks_due_date`, `idx_tasks_priority`, `idx_tasks_team_id`.
12. **`task_assignees`**
   - `id` (PK), `task_id` (FK -> `tasks.id` ON DELETE CASCADE), `user_id` (FK -> `users.id` ON DELETE CASCADE), `assignment_type` (`PRIMARY`|`COLLABORATOR`), `assigned_by` (FK -> `users.id`), `assigned_at`.
   - Constraint: `UNIQUE (task_id, user_id)`.
   - Indexes: `idx_task_assignees_user_id`.
13. **`subtasks`**
   - `id` (PK), `task_id` (FK -> `tasks.id` ON DELETE CASCADE), `title`, `is_completed` (BOOLEAN DEFAULT FALSE), `assigned_to` (FK -> `users.id` ON DELETE SET NULL), `sort_order` (INTEGER DEFAULT 0), `created_at`, `updated_at`.
   - Indexes: `idx_subtasks_task_id`.
14. **`task_dependencies`**
   - `id` (PK), `task_id` (FK -> `tasks.id` ON DELETE CASCADE), `depends_on_task_id` (FK -> `tasks.id` ON DELETE CASCADE), `dependency_type` (`BLOCKS`|`RELATES_TO`), `created_at`.
   - Constraints: `UNIQUE (task_id, depends_on_task_id)`, `CHECK (task_id <> depends_on_task_id)`.
15. **`task_comments`**
   - `id` (PK), `task_id` (FK -> `tasks.id` ON DELETE CASCADE), `author_id` (FK -> `users.id`), `parent_comment_id` (FK -> `task_comments.id` ON DELETE CASCADE), `content` (TEXT NOT NULL), `mentioned_user_ids` (TEXT / JSONB), `created_at`, `updated_at`.
   - Indexes: `idx_task_comments_task_id`.
16. **`task_attachments`**
   - `id` (PK), `task_id` (FK -> `tasks.id` ON DELETE CASCADE), `uploaded_by` (FK -> `users.id`), `original_filename`, `stored_filename` (UNIQUE), `content_type`, `file_size_bytes`, `storage_path`, `created_at`.
   - Indexes: `idx_task_attachments_task_id`.
20. **`time_entries`**
   - `id` (PK), `task_id` (FK -> `tasks.id` ON DELETE CASCADE), `user_id` (FK -> `users.id` ON DELETE CASCADE), `hours_logged` (NUMERIC(6,2) CHECK > 0), `work_date` (DATE), `notes`, `created_at`, `updated_at`.
   - Indexes: `idx_time_entries_task_user`.

### E. Collaboration, Notifications, Calendar & Audit
17. **`notifications`**
   - `id` (PK), `recipient_id` (FK -> `users.id` ON DELETE CASCADE), `category` (`TASK_ASSIGNED`|`DEADLINE_REMINDER`|`OVERDUE_ALERT`|`PROJECT_UPDATE`|`COMMENT_MENTION`|`APPROVAL`|`ANNOUNCEMENT`), `title`, `message`, `reference_type` (`PROJECT`|`TASK`|`CLIENT_REQUEST`|`MEETING`), `reference_id`, `is_read` (BOOLEAN DEFAULT FALSE), `read_at`, `created_at`.
   - Indexes: `idx_notifications_recipient_read_created`.
   - *Supporting table*: **`notification_preferences`** (`id` PK, `user_id` FK UNIQUE, `in_app_enabled`, `email_enabled`, `deadline_reminder_hours`, `muted_categories` JSONB, `updated_at`).
18. **`announcements`**
   - `id` (PK), `author_id` (FK -> `users.id`), `scope` (`ORGANIZATION`|`PROJECT`|`TEAM`), `project_id` (FK -> `projects.id` ON DELETE CASCADE NULLABLE), `team_id` (FK -> `teams.id` ON DELETE CASCADE NULLABLE), `title`, `content`, `is_pinned` (BOOLEAN DEFAULT FALSE), `created_at`, `updated_at`.
   - *(Note: `announcements` unifies organization, project, and team announcements cleanly without creating a redundant `team_announcements` table.)*
19. **`meetings`**
   - `id` (PK), `project_id` (FK -> `projects.id` ON DELETE CASCADE NULLABLE), `organizer_id` (FK -> `users.id`), `title`, `description`, `meeting_link`, `start_time` (`TIMESTAMPTZ`), `end_time` (`TIMESTAMPTZ`), `created_at`, `updated_at`.
   - *Supporting table*: **`meeting_participants`** (`id` PK, `meeting_id` FK, `user_id` FK, `rsvp_status`, `UNIQUE(meeting_id, user_id)`).
21. **`activity_logs`**
   - `id` (PK), `actor_id` (FK -> `users.id` ON DELETE SET NULL), `entity_type`, `entity_id`, `action`, `details` (JSONB), `ip_address`, `created_at`.
   - Indexes: `idx_activity_logs_entity`, `idx_activity_logs_actor_created`.
- *Supporting collaboration tables*:
  - **`project_discussions`**: `id` (PK), `project_id` (FK), `author_id` (FK), `parent_id` (FK NULLABLE), `content`, `mentioned_user_ids` (JSONB), `created_at`, `updated_at`.
  - **`project_documents`**: `id` (PK), `project_id` (FK), `uploaded_by` (FK), `doc_type` (`ARCHITECTURE`|`REQUIREMENT`|`DELIVERABLE`|`GENERAL`), `title`, `is_client_visible` (BOOLEAN DEFAULT FALSE), `original_filename`, `stored_filename`, `content_type`, `file_size_bytes`, `storage_path`, `created_at`.

## 3. Flyway Migration Plan (`database/migrations/`)
- `V1__init_auth_and_rbac.sql`: `users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `refresh_tokens`, `password_reset_tokens`, `email_verification_tokens`, `login_history`.
- `V2__init_organization_and_teams.sql`: `departments`, `teams`, `team_members` (plus `users.department_id` FK).
- `V3__init_projects_and_workflows.sql`: `client_requests`, `projects`, `project_members`, `project_milestones`, `project_approvals`, `project_discussions`, `project_documents`.
- `V4__init_tasks_and_collaboration.sql`: `tasks`, `task_assignees`, `subtasks`, `task_dependencies`, `task_comments`, `task_attachments`, `time_entries`, `notifications`, `announcements`, `meetings`, `meeting_participants`, `activity_logs`.
- `V5__seed_roles_permissions_departments.sql`: Idempotent seed data for the 6 roles, permission matrix, and 7 default departments.
