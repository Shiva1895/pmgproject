# REST API Architecture & Design (`/api/v1`)

## 1. Response Envelope & Conventions

All REST endpoints return a consistent JSON wrapper:

```json
{
  "success": true,
  "message": "Operation completed",
  "data": {},
  "timestamp": "2026-12-12T10:30:00Z"
}
```

Paginated endpoints return `PageResponse<T>` inside `data` (`content`, `page`, `size`, `totalElements`, `totalPages`, `last`).
Validation errors return HTTP `400` with field-level `errors` map; unauthorized returns `401`; forbidden returns `403`; missing resources return `404`; invalid workflow transitions return `409` or `422`.
Interactive OpenAPI / Swagger UI will be served at `/swagger-ui.html` and `/v3/api-docs`.

## 2. Endpoint Groups

| Base Path | Key Endpoints | Primary Roles |
| :--- | :--- | :--- |
| `/api/v1/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `POST /verify-email`, `POST /forgot-password`, `POST /reset-password`, `POST /change-password`, `GET /sessions`, `DELETE /sessions/{id}`, `GET /login-history` | Public / Authenticated |
| `/api/v1/users` | `GET /me`, `PUT /me`, `POST /me/avatar`, `GET /`, `POST /`, `GET /{id}`, `PUT /{id}`, `PATCH /{id}/status` (activate/suspend), `PUT /{id}/roles` | Authenticated / CEO |
| `/api/v1/roles` | `GET /`, `GET /permissions`, `PUT /{id}/permissions` | CEO |
| `/api/v1/departments` | `GET /`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `PATCH /{id}/head` | Authenticated (View) / CEO (Write) |
| `/api/v1/teams` | `GET /`, `POST /`, `GET /{id}`, `PUT /{id}`, `POST /{id}/members`, `DELETE /{id}/members/{userId}`, `PATCH /{id}/leader`, `GET /{id}/workload` | CEO / PM / TA / Team Lead |
| `/api/v1/clients` | `POST /requests`, `GET /requests`, `GET /requests/{id}`, `PATCH /requests/{id}/review`, `POST /requests/{id}/convert`, `POST /projects/{id}/feedback` | Client / CEO / PM / TA |
| `/api/v1/projects` | `GET /`, `POST /`, `GET /{id}`, `PUT /{id}`, `PATCH /{id}/status`, `PATCH /{id}/archive`, `DELETE /{id}`, `PUT /{id}/leadership` (PM & TAs), `POST /{id}/members`, `DELETE /{id}/members/{userId}`, `GET /{id}/dashboard` | RBAC + Project Membership |
| `/api/v1/milestones` | `GET /project/{projectId}`, `POST /`, `PUT /{id}`, `PATCH /{id}/status`, `POST /{id}/approve`, `DELETE /{id}` | PM / TA / CEO / Client (view approved) |
| `/api/v1/tasks` | `GET /`, `GET /my-tasks`, `POST /`, `GET /{id}`, `PUT /{id}`, `DELETE /{id}`, `PATCH /{id}/status` (Kanban drag-drop + order), `PATCH /{id}/progress`, `PUT /{id}/assignees`, `POST /{id}/subtasks`, `PATCH /subtasks/{subtaskId}`, `POST /{id}/dependencies`, `DELETE /{id}/dependencies/{depId}`, `POST /{id}/submit`, `POST /{id}/attachments` | RBAC + Project/Task Scope |
| `/api/v1/approvals` | `GET /pending`, `POST /tasks/{taskId}/decide`, `POST /projects/{projectId}/stage-decide` | Team Leader / PM / TA / CEO |
| `/api/v1/comments` | `GET /tasks/{taskId}`, `POST /tasks/{taskId}`, `PUT /{commentId}`, `DELETE /{commentId}` | Project/Task Members |
| `/api/v1/collaboration` | `GET /projects/{projectId}/discussions`, `POST /projects/{projectId}/discussions`, `GET /projects/{projectId}/documents`, `POST /projects/{projectId}/documents`, `GET /documents/{docId}/download`, `GET /announcements`, `POST /announcements`, `GET /activity-logs` | Project/Team Members |
| `/api/v1/time-entries` | `GET /my`, `GET /task/{taskId}`, `POST /start-timer`, `POST /stop-timer/{id}`, `POST /manual`, `PUT /{id}`, `DELETE /{id}` | Employee (Own Entries Only) |
| `/api/v1/notifications` | `GET /`, `GET /unread-count`, `PATCH /{id}/read`, `PATCH /read-all`, `GET /preferences`, `PUT /preferences` (+ WebSocket `/ws` STOMP `/user/queue/notifications`) | Authenticated |
| `/api/v1/calendar` | `GET /events` (tasks, milestones, meetings filtered by range/project/team/user), `POST /meetings`, `PUT /meetings/{id}`, `DELETE /meetings/{id}`, `PATCH /meetings/{id}/rsvp` | Authenticated |
| `/api/v1/analytics` | `GET /ceo`, `GET /pm`, `GET /ta`, `GET /team`, `GET /personal`, `GET /project/{id}` | Role-scoped |
| `/api/v1/reports` | `GET /projects/{id}/pdf`, `GET /tasks/csv`, `GET /team/{id}/pdf`, `GET /employees/{id}/csv`, `GET /organization/monthly/pdf` | Authorized Roles |
| `/api/v1/ai` | `GET /status`, `POST /project-plan`, `POST /task-breakdown`, `POST /task-description`, `POST /deadline-recommendation`, `GET /risks`, `GET /productivity-insights`, `POST /project-summary`, `GET /priority-recommendations` | Authenticated (Role-scoped) |
| `/api/v1/search` | `GET /?q=&types=&status=&priority=&projectId=&departmentId=&teamId=&assigneeId=&from=&to=&page=&size=&sort=` | Authenticated (RBAC-filtered results) |
