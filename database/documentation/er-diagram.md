# Entity Relationship Diagram — Smart Task and Project Management System

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned_to
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : included_in
    users ||--o{ refresh_tokens : owns
    users ||--o{ password_reset_tokens : requests
    users ||--o{ email_verification_tokens : verifies
    users ||--o{ login_history : records

    departments ||--o{ users : employs
    departments ||--o{ teams : contains
    users ||--o{ departments : heads
    users ||--o{ teams : leads
    teams ||--o{ team_members : includes
    users ||--o{ team_members : belongs_to

    users ||--o{ client_requests : submits
    client_requests ||--o| projects : converts_to
    users ||--o{ projects : manages_or_architects
    projects ||--o{ project_members : assigns
    users ||--o{ project_members : participates
    teams ||--o{ project_members : assigned_via
    projects ||--o{ project_milestones : defines
    projects ||--o{ project_approvals : requires
    users ||--o{ project_approvals : decides
    projects ||--o{ project_discussions : hosts
    projects ||--o{ project_documents : stores

    projects ||--o{ tasks : contains
    project_milestones ||--o{ tasks : groups
    teams ||--o{ tasks : owns
    tasks ||--o{ task_assignees : assigned_to
    users ||--o{ task_assignees : works_on
    tasks ||--o{ subtasks : breaks_into
    tasks ||--o{ task_dependencies : depends_on
    tasks ||--o{ task_comments : receives
    tasks ||--o{ task_attachments : attaches
    tasks ||--o{ time_entries : logs
    users ||--o{ time_entries : records

    users ||--o{ notifications : receives
    users ||--o{ announcements : publishes
    projects ||--o{ announcements : scopes
    teams ||--o{ announcements : scopes
    projects ||--o{ meetings : schedules
    meetings ||--o{ meeting_participants : invites
    users ||--o{ meeting_participants : attends
    users ||--o{ activity_logs : triggers
```
