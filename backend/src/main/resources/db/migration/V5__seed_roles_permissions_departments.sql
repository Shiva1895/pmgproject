-- V5: Seed Core Roles, Permissions, and 7 Default Departments

INSERT INTO roles (name, display_name, description) VALUES
('CEO', 'CEO / Super Admin', 'Organization-wide governance, approvals, analytics, and user management'),
('PROJECT_MANAGER', 'Project Manager', 'Manage assigned projects, milestones, tasks, and delivery reports'),
('TECHNICAL_ARCHITECT', 'Technical Architect', 'System architecture, technical reviews, and cross-team alignment'),
('TEAM_LEADER', 'Team Leader', 'Manage team workload, task distribution, and task review'),
('TEAM_MEMBER', 'Team Member / Developer', 'Execute assigned tasks, log hours, collaborate, and submit work'),
('CLIENT', 'Client', 'Submit project requests, track milestones, and review deliverables');

INSERT INTO departments (code, name, description) VALUES
('FRONTEND_DEVELOPMENT', 'Frontend Development', 'React, TypeScript, and modern client interfaces'),
('BACKEND_DEVELOPMENT', 'Backend Development', 'Java, Spring Boot, APIs, and distributed services'),
('DATABASE_MANAGEMENT', 'Database Management', 'PostgreSQL architecture, indexing, and data modeling'),
('UI_UX_DESIGN', 'UI/UX Design', 'Design systems, prototyping, and accessibility'),
('QUALITY_ASSURANCE', 'Quality Assurance', 'Automated testing, security validation, and QA'),
('DEVOPS', 'DevOps', 'CI/CD pipelines, Docker, observability, and cloud infrastructure'),
('PROJECT_MANAGEMENT', 'Project Management', 'Agile delivery, sprint governance, and stakeholder alignment');

INSERT INTO permissions (code, module, description) VALUES
('ORG_DASHBOARD_VIEW', 'ANALYTICS', 'View organization-wide dashboard'),
('USER_MANAGE', 'USERS', 'Create, update, activate, suspend users and assign roles'),
('DEPARTMENT_MANAGE', 'ORG', 'Create and manage departments and department heads'),
('TEAM_MANAGE', 'ORG', 'Create teams and manage team members'),
('CLIENT_REQUEST_SUBMIT', 'CLIENTS', 'Submit new client project requests'),
('CLIENT_REQUEST_APPROVE', 'CLIENTS', 'Approve client requests and assign leadership'),
('PROJECT_CREATE', 'PROJECTS', 'Create and archive projects'),
('PROJECT_UPDATE', 'PROJECTS', 'Update project details and milestones'),
('PROJECT_APPROVE', 'APPROVALS', 'Final project completion approval'),
('TASK_MANAGE', 'TASKS', 'Create, assign, and manage tasks'),
('TASK_EXECUTE', 'TASKS', 'Update assigned task progress and log time'),
('TASK_REVIEW', 'APPROVALS', 'Approve or reject submitted tasks'),
('REPORT_EXPORT', 'REPORTS', 'Export PDF and CSV reports'),
('AI_USE', 'AI', 'Use AI Smart Assistant capabilities');
