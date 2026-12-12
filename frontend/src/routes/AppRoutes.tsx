import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AppLayout } from '@/layouts/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';

import { LandingPage } from '@/pages/public/LandingPage';
import { AboutPage } from '@/pages/public/AboutPage';
import { FeaturesPage } from '@/pages/public/FeaturesPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';

import { RoleDashboardRouter } from '@/pages/dashboards/RoleDashboardRouter';
import { CeoDashboard } from '@/pages/dashboards/CeoDashboard';
import { PmDashboard } from '@/pages/dashboards/PmDashboard';
import { TaDashboard } from '@/pages/dashboards/TaDashboard';
import { TeamLeaderDashboard } from '@/pages/dashboards/TeamLeaderDashboard';
import { EmployeeDashboard } from '@/pages/dashboards/EmployeeDashboard';
import { ClientDashboard } from '@/pages/dashboards/ClientDashboard';

import { ProjectsListPage } from '@/pages/projects/ProjectsListPage';
import { ProjectCreateEditPage } from '@/pages/projects/ProjectCreateEditPage';
import { ProjectDetailsPage } from '@/pages/projects/ProjectDetailsPage';
import { TasksWorkspacePage } from '@/pages/tasks/TasksWorkspacePage';
import { TaskDetailsPage } from '@/pages/tasks/TaskDetailsPage';
import { TeamsAndDepartmentsPage } from '@/pages/org/TeamsAndDepartmentsPage';
import { EmployeesAdminPage } from '@/pages/org/EmployeesAdminPage';
import { ClientRequestsPage } from '@/pages/workflow/ClientRequestsPage';
import { ApprovalsCenterPage } from '@/pages/workflow/ApprovalsCenterPage';
import { CalendarPage } from '@/pages/collaboration/CalendarPage';
import { CollaborationPage } from '@/pages/collaboration/CollaborationPage';
import { NotificationsPage } from '@/pages/collaboration/NotificationsPage';
import { ActivityLogsPage } from '@/pages/collaboration/ActivityLogsPage';
import { AiAssistantPage } from '@/pages/intelligence/AiAssistantPage';
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage';
import { ReportsPage } from '@/pages/analytics/ReportsPage';
import { ProfilePage } from '@/pages/account/ProfilePage';
import { SettingsPage } from '@/pages/account/SettingsPage';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route element={<PublicLayout />}>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
    </Route>

    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<RoleDashboardRouter />} />
        <Route element={<ProtectedRoute roles={['CEO']} />}>
          <Route path="/dashboard/ceo" element={<CeoDashboard />} />
          <Route path="/projects/new" element={<ProjectCreateEditPage />} />
          <Route path="/admin/users" element={<EmployeesAdminPage />} />
        </Route>
        <Route element={<ProtectedRoute roles={['PROJECT_MANAGER', 'CEO']} />}>
          <Route path="/dashboard/pm" element={<PmDashboard />} />
          <Route path="/projects/:id/edit" element={<ProjectCreateEditPage />} />
        </Route>
        <Route element={<ProtectedRoute roles={['TECHNICAL_ARCHITECT', 'CEO']} />}>
          <Route path="/dashboard/ta" element={<TaDashboard />} />
        </Route>
        <Route element={<ProtectedRoute roles={['TEAM_LEADER', 'CEO']} />}>
          <Route path="/dashboard/team-leader" element={<TeamLeaderDashboard />} />
        </Route>
        <Route path="/dashboard/employee" element={<EmployeeDashboard />} />
        <Route path="/dashboard/client" element={<ClientDashboard />} />

        <Route path="/projects" element={<ProjectsListPage />} />
        <Route path="/projects/:id" element={<ProjectDetailsPage />} />
        <Route path="/tasks" element={<TasksWorkspacePage />} />
        <Route path="/tasks/:id" element={<TaskDetailsPage />} />
        <Route path="/teams" element={<TeamsAndDepartmentsPage />} />
        <Route path="/client-requests" element={<ClientRequestsPage />} />
        <Route path="/approvals" element={<ApprovalsCenterPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/collaboration" element={<CollaborationPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/activity-logs" element={<ActivityLogsPage />} />
        <Route path="/ai-assistant" element={<AiAssistantPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
