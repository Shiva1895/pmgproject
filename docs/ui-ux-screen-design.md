# SmartTask UI/UX Screen Design Specification

## Purpose

This document defines the layout and interaction behavior for the implemented and planned
screens in the SmartTask frontend. It complements `ui-ux-plan.md` and should be used for
consistent page implementation.

## 1. Shared Page Structure

Every authenticated page uses the `AppLayout` shell:

```text
+----------------------+-----------------------------------------------+
| Brand / Role         | Search                    AI  Theme  Bell  User |
+----------------------+-----------------------------------------------+
|                      | Breadcrumb / Page title        Primary action |
| Role-filtered nav    |------------------------------------------------|
| Dashboard            |                                               |
| Projects             |               Page content                    |
| Tasks                |                                               |
| Requests / Approvals |                                               |
| Teams / Calendar     |                                               |
| Analytics / Reports  |                                               |
| AI Assistant         |                                               |
+----------------------+-----------------------------------------------+
```

- Keep the page title and primary action in a single page header.
- Put secondary actions in an overflow menu or beside the title.
- Use a maximum content width of `1600px`.
- Use `16px` mobile padding, `24px` desktop padding, and `24px` card gutters.
- Preserve sidebar state only within the current session; reset it on full reload.

## 2. Responsive Navigation

| Viewport | Navigation behavior |
| --- | --- |
| Desktop, 1024px and above | Fixed 256px sidebar; collapses to a 72px icon rail |
| Tablet and mobile, below 1024px | Sidebar becomes a left drawer with backdrop |
| All sizes | Top search, AI shortcut, theme, notifications, and profile remain accessible |

When the sidebar is open on mobile:

1. Lock the background from horizontal overflow.
2. Close the drawer after navigation.
3. Close it when the backdrop or close button is activated.
4. Return focus to the menu trigger when the drawer closes.

## 3. Page Specifications

### 3.1 Public and Authentication Screens

Public pages use `PublicLayout` and a centered content column:

- Landing: navigation, concise product statement, role-oriented feature preview, and CTA.
- About: product purpose and role coverage.
- Features: feature cards grouped by project, task, collaboration, analytics, and AI.
- Login: email, password, remember-me, forgot-password link, submit, and registration link.
- Register: role-appropriate account fields, password guidance, terms acknowledgement, and submit.
- Forgot password: email-only form followed by a confirmation state.
- Reset password: new password, confirmation, strength guidance, and invalid-link state.

Authentication forms use one primary submit action, inline field errors, and a persistent
toast or alert for network/authentication failures.

### 3.2 Dashboard

The dashboard router selects a role-specific screen:

| Role | First information priority |
| --- | --- |
| CEO | Organization KPIs, request and approval queues, risk summary |
| Project Manager | Project health, milestones, workload, and escalations |
| Technical Architect | Technical scope, reviews, dependencies, and risks |
| Team Leader | Team capacity, submissions, overdue work, and velocity |
| Team Member | Today’s tasks, active work, deadlines, and notifications |
| Client | Request status, project progress, and deliverables |

Dashboard cards follow this order:

1. KPI strip: 2 columns on mobile, 3-4 columns on desktop.
2. Highest-priority action queue.
3. Progress or risk visualization.
4. Secondary lists and recent activity.

Every metric card includes a label, value, change context, icon, and optional comparison
period. Avoid decorative charts when the underlying list is empty.

### 3.3 Projects

**Projects list**

- Header: "Projects", search, status filter, primary "New Project" action.
- Desktop: sortable table with project, lead, status, progress, health, due date, and menu.
- Mobile: project cards preserving status, progress, and due date.
- Card and table row actions open details, edit, archive, or share.

**Project details**

Use tabbed sections:

- Overview: summary, status, lead, dates, health, and description.
- Tasks: filtered task workspace scoped to the project.
- Milestones: chronological timeline with completion state.
- Team: role and responsibility list.
- Files: deliverables and document attachments.
- Activity: chronological project events.

The sticky action area provides Edit, Add Task, and more actions when permitted.

### 3.4 Tasks Workspace

The workspace supports Kanban, list, and calendar modes. Filters remain visible in the
toolbar and are shared between modes.

**Kanban**

- Columns: Backlog, To Do, In Progress, In Review, Blocked, Completed.
- Cards show key, title, priority, due date, progress, assignee, comments, subtasks, and
  dependency state.
- Dragging changes status with an optimistic UI update and rollback plus an error toast.
- Keyboard and assistive users receive status menu alternatives.

**List**

- Columns: key, task, status, priority, assignee, project, due date, and progress.
- Use row hover and selection states, without hiding the primary task link.
- Open details in a right-side drawer or dedicated route on narrow screens.

**Calendar**

- Monthly default, with week and day controls.
- Date cells show a bounded task preview and a "+N more" indicator.
- Selecting a date filters tasks or opens the create-task form.

### 3.5 Task Details

Use a two-column desktop drawer or page:

```text
+--------------------------------------+---------------------------+
| Task key and title                   | Status / Priority         |
| Description and checklist            | Assignee / Due date       |
| Subtasks                             | Project / Milestone       |
| Deliverable upload                   | Dependencies              |
| Comments and activity                | Watchers / Activity       |
+--------------------------------------+---------------------------+
```

Changes show saving feedback. Submitted work moves to a review state and requires a
Team Leader, PM, TA, or CEO action according to backend authorization.

### 3.6 Approval and Client Request Screens

Use a queue plus detail layout on desktop and a single-column workflow on mobile.

- Queue items include requester, request type, submitted time, status, priority, and SLA.
- Detail panels show complete submitted data and prior comments.
- Primary actions are contextual: Approve, Request Changes, Reject, Assign, or Complete.
- Destructive or high-impact actions require a confirmation dialog.
- Successful transitions update the list, detail status, timeline, and notification count.

### 3.7 Collaboration, Calendar, and Notifications

- Collaboration: left conversation or channel list and main thread on desktop.
- Calendar: toolbar, filter chips, month/week/day switcher, and an event detail popover.
- Notifications: filter by unread/type, grouped by Today, This Week, Earlier.
- Mark-all-read remains visible without requiring the user to scroll through every item.

### 3.8 Analytics and Reports

- Global filters appear above the report canvas.
- Use KPI cards above charts.
- Charts include text summaries, legends, tooltips, and accessible table alternatives.
- Report export offers PDF and CSV when supported by the endpoint.
- Export and loading states must not move unrelated page controls.

### 3.9 AI Assistant

AI screens must clearly distinguish live AI output from heuristic fallback:

- Display provider or fallback status near the top.
- Label AI-generated content with an `AI` badge.
- Source suggestions as suggestions, never as confirmed actions.
- Use "Apply as Draft" for generated task or plan content.
- Require normal form validation and authorization before persistence.
- When the provider is unavailable, explain that database heuristics are being used.

## 4. Component and State Standards

Reusable components live in `frontend/src/components/ui/`.

| State | Required behavior |
| --- | --- |
| Loading | Skeleton matching the final layout; disable duplicate submit actions |
| Empty | Context-specific explanation and an allowed next action |
| Error | Retryable inline alert or toast; retain entered form values |
| Success | Confirmation toast and immediate, focused data refresh |
| Disabled | Muted styling plus an explanation for permission or prerequisite limits |

For data tables and cards:

- Keep first-column identifiers visible.
- Avoid horizontal page overflow; scroll only within the table.
- Preserve sort and filter state until explicitly reset.
- Use `role="status"` for background updates and `aria-live="polite"` for non-modal feedback.

## 5. Interaction and Accessibility

- Use visible keyboard focus rings on all interactive controls.
- Dialogs trap focus and return it to the opener on close.
- Use native buttons for actions and links for navigation.
- Do not communicate status by color alone; pair status color with text or an icon.
- Touch targets are at least `44px` high on mobile.
- Toast messages remain visible long enough to read and provide an accessible close control.
- Modal and drawer copy starts with a concise title and primary outcome.
- Respect `prefers-reduced-motion`; replace layout animations with instant state changes.

## 6. Implementation Checklist

For each new screen:

1. Add the route and role guard in `AppRoutes.tsx`.
2. Add or reuse role-filtered navigation in `AppLayout.tsx`.
3. Reuse UI primitives for buttons, cards, badges, inputs, and modals.
4. Implement loading, empty, error, and success states.
5. Add mobile and desktop layouts.
6. Verify keyboard use, focus behavior, and text contrast.
7. Verify API errors do not create success-shaped feedback.
