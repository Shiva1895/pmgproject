# UI/UX Design Plan — Smart Task and Project Management System

## 1. Visual Identity & Design Tokens

Inspired by **Linear, ClickUp, Jira, Asana, and Notion**, balancing high information density with calm, distraction-free clarity.

### Color Palette
- **Primary Brand**: Deep Navy `#172554` (sidebar dark anchor, primary headers, high-authority badges)
- **Secondary / Interactive**: Royal Blue `#2563EB` (primary CTAs, active nav indicators, links)
- **AI & Smart Features Accent**: Violet `#7C3AED` (AI Assistant triggers, AI-generated badges, smart insights)
- **Light Mode Surface**:
  - Page Background: `#F8FAFC`
  - Card / Elevated Surface: `#FFFFFF`
  - Border / Divider: `#E2E8F0`
  - Primary Text: `#0F172A`, Muted Text: `#64748B`
- **Dark Mode Surface**:
  - Page Background: `#0B1120`
  - Card / Elevated Surface: `#111827`
  - Border / Divider: `#1F2937`
  - Primary Text: `#F8FAFC`, Muted Text: `#94A3B8`
- **Semantic Status**:
  - Success: `#16A34A` / `#22C55E`
  - Warning: `#D97706` / `#F59E0B`
  - Danger / Overdue: `#DC2626` / `#EF4444`

### Typography & Geometry
- **Font Family**: `Inter` (UI & body), `JetBrains Mono` (task keys `STPM-01-T14`, timestamps, metrics).
- **Radii**: `rounded-xl` (`12px`) for dashboard cards & modals; `rounded-lg` (`8px`) for inputs, buttons, and Kanban cards; `rounded-full` for avatars and status pills.
- **States**: Every data-driven component implements explicit **Loading** (skeleton loaders), **Empty** (actionable empty state CTA), **Success**, and **Error** (retryable alert banner) states.

## 2. Application Layout Shell

1. **Left Collapsible Sidebar** (responsive drawer on mobile):
   - Workspace Brand & Role Badge
   - Role-filtered Navigation:
     - Dashboard (auto-routed to role-specific dashboard)
     - Projects
     - Tasks (Kanban / List / Calendar)
     - Client Requests (CEO / PM / TA / Client)
     - Teams & Departments (CEO / PM / TA / Team Lead)
     - Calendar & Meetings
     - Analytics & Reports
     - AI Smart Assistant
     - User & Role Admin (CEO only)
2. **Top Navigation Bar**:
   - Mobile menu toggle (`< lg`)
   - **Global Search Command Bar** (`Ctrl/Cmd + K`) searching Projects, Tasks, Employees, Teams, Milestones with instant filters
   - **AI Assistant Quick Trigger** (Violet badge)
   - **Theme Toggle** (Light / Dark)
   - **Notification Center Bell** (live WebSocket unread badge + popover with categories, mark read, mark all read)
   - **User Profile Menu** (avatar, role, profile settings, logout)
3. **Main Workspace Canvas**: Responsive fluid grid (`max-w-[1600px]`), breadcrumbs, contextual action bar.

## 3. Six Dedicated Role Dashboards

| Role | Primary Focus & Widgets | Key Role Actions |
| :--- | :--- | :--- |
| **CEO / Super Admin** | Org-wide KPIs (active/completed/delayed projects, headcount, overdue rate), Pending Client Requests queue, Project Completion Approval queue, Org-wide Department Performance chart, Risk Alerts | Review/Approve client requests, Assign PM & TA, Create/Archive projects, Approve final project completion, Manage users & roles |
| **Project Manager (PM)** | Assigned projects health matrix, Milestone progress & slippage alerts, Team workload distribution, Escalation queue, Weekly sprint velocity | Create milestones & tasks, Assign teams & team leaders, Review deliverables, Escalate blockers to CEO, Export project PDF/CSV |
| **Technical Architect (TA)** | Assigned projects technical scope, Architecture documents repository, Technical tasks awaiting review, Cross-team dependency bottlenecks (FE/BE/DB) | Upload architecture docs, Review & approve technical tasks, Flag architectural risks, Sign off technical deliverables |
| **Team Leader** | Team capacity & member workload bars, Submitted tasks pending review (`IN_REVIEW`), Overdue/Blocked team tasks, Team velocity | Distribute tasks to members, Approve/return submitted tasks, Report blockers to PM & TA, Post team announcements |
| **Team Member / Developer** | "My Tasks Today" & upcoming deadlines, Active Kanban focus list, Personal productivity & logged hours chart, Recent mentions/notifications | Update task status & %, Log actual hours, Upload deliverables, Add comments/subtasks, Submit completed work for review |
| **Client** | Submitted project requests tracker, Active project progress & milestone timeline, Deliverables awaiting client feedback, Organization communication thread | Submit new project request, Track milestones & progress %, Review deliverables & submit feedback |

## 4. Smart Task Management Views

1. **Kanban Board** (`@dnd-kit`): Columns for `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `BLOCKED`, `COMPLETED`. Cards display `taskKey`, priority chip, due date (red highlight if overdue), progress bar, subtask counter, assignee avatars, and dependency indicator. Dragging persists status + order via backend API with RBAC validation and optimistic rollback on error.
2. **List View**: Sortable, filterable enterprise table (status, priority, deadline, assignee, project, department) with inline quick-status / progress inspection and slide-over task detail drawer.
3. **Calendar View**: Monthly / Weekly / Daily schedule toggling task deadlines, project milestones, and meetings with project & task filters.

## 5. AI Assistant Experience

- Dedicated `/ai-assistant` workspace + contextual "Ask AI" slide-over in Project & Task pages.
- Explicit **AI Status Banner**:
  - When configured: displays active provider (`AI Powered` badge) + `AI-Generated` tags on every suggestion.
  - When unconfigured or unavailable: displays a clear **Setup / Heuristic Fallback Mode** banner explaining environment configuration (`AI_PROVIDER`, `AI_API_KEY`) while providing real DB-driven heuristic risk/priority/workload insights.
- Interactive **"Apply as Draft"** actions (e.g., AI Task Breakdown generates editable task drafts that the authorized user reviews and submits through standard validated endpoints).
