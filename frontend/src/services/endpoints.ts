import { apiClient } from './api';
import type {
  AiResponsePayload,
  AiStatusResponse,
  ApiResponse,
  AuthResponse,
  CalendarEventItem,
  ClientRequestItem,
  DashboardMetrics,
  Department,
  Milestone,
  NotificationItem,
  PageResponse,
  ProjectSummary,
  RoleName,
  TaskItem,
  TaskStatus,
  Team,
  UserSummary,
} from '@/types';

const unwrap = async <T,>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> => {
  const res = await promise;
  return res.data.data;
};

export const authApi = {
  login: (payload: { emailOrUsername: string; password: string }) =>
    unwrap<AuthResponse>(apiClient.post('/auth/login', payload)),
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
    accountType: 'CLIENT' | 'EMPLOYEE';
    designation?: string;
  }) => unwrap<AuthResponse>(apiClient.post('/auth/register', payload)),
  logout: (refreshToken?: string | null) =>
    unwrap<void>(apiClient.post('/auth/logout', { refreshToken })),
  forgotPassword: (email: string) =>
    unwrap<{ resetTokenPreview?: string; message: string }>(
      apiClient.post('/auth/forgot-password', { email })
    ),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    unwrap<void>(apiClient.post('/auth/reset-password', payload)),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    unwrap<void>(apiClient.post('/auth/change-password', payload)),
  verifyEmail: (token: string) => unwrap<void>(apiClient.post('/auth/verify-email', { token })),
  getLoginHistory: () => unwrap<Array<Record<string, unknown>>>(apiClient.get('/auth/login-history')),
  getSessions: () => unwrap<Array<Record<string, unknown>>>(apiClient.get('/auth/sessions')),
  revokeSession: (id: number) => unwrap<void>(apiClient.delete(`/auth/sessions/${id}`)),
};

export const usersApi = {
  me: () => unwrap<UserSummary>(apiClient.get('/users/me')),
  updateMe: (payload: Partial<UserSummary>) => unwrap<UserSummary>(apiClient.put('/users/me', payload)),
  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return unwrap<UserSummary>(
      apiClient.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  list: (params?: { search?: string; role?: RoleName; page?: number; size?: number }) =>
    unwrap<PageResponse<UserSummary>>(apiClient.get('/users', { params })),
  create: (payload: Record<string, unknown>) => unwrap<UserSummary>(apiClient.post('/users', payload)),
  updateStatus: (id: number, payload: { active?: boolean; suspended?: boolean; suspendedReason?: string }) =>
    unwrap<UserSummary>(apiClient.patch(`/users/${id}/status`, payload)),
  assignRoles: (id: number, roles: RoleName[]) =>
    unwrap<UserSummary>(apiClient.put(`/users/${id}/roles`, { roles })),
};

export const departmentsApi = {
  list: () => unwrap<Department[]>(apiClient.get('/departments')),
  create: (payload: { code: string; name: string; description?: string; headUserId?: number }) =>
    unwrap<Department>(apiClient.post('/departments', payload)),
  update: (id: number, payload: { name: string; description?: string; headUserId?: number }) =>
    unwrap<Department>(apiClient.put(`/departments/${id}`, payload)),
};

export const teamsApi = {
  list: (departmentId?: number) =>
    unwrap<Team[]>(apiClient.get('/teams', { params: departmentId ? { departmentId } : undefined })),
  get: (id: number) => unwrap<Team>(apiClient.get(`/teams/${id}`)),
  create: (payload: { departmentId: number; name: string; description?: string; teamLeaderId?: number }) =>
    unwrap<Team>(apiClient.post('/teams', payload)),
  addMember: (teamId: number, payload: { userId: number; memberRole: 'LEADER' | 'MEMBER'; weeklyCapacityHours?: number }) =>
    unwrap<Team>(apiClient.post(`/teams/${teamId}/members`, payload)),
  removeMember: (teamId: number, userId: number) =>
    unwrap<Team>(apiClient.delete(`/teams/${teamId}/members/${userId}`)),
};

export const clientsApi = {
  listRequests: () => unwrap<ClientRequestItem[]>(apiClient.get('/clients/requests')),
  submitRequest: (payload: Record<string, unknown>) =>
    unwrap<ClientRequestItem>(apiClient.post('/clients/requests', payload)),
  reviewRequest: (id: number, payload: { status: string; reviewNotes?: string }) =>
    unwrap<ClientRequestItem>(apiClient.patch(`/clients/requests/${id}/review`, payload)),
  convertToProject: (
    id: number,
    payload: {
      projectKey: string;
      projectManagerId: number;
      technicalArchitectId: number;
      startDate?: string;
      deadline?: string;
    }
  ) => unwrap<ProjectSummary>(apiClient.post(`/clients/requests/${id}/convert`, payload)),
  submitFeedback: (projectId: number, payload: { rating?: number; comments: string }) =>
    unwrap<void>(apiClient.post(`/clients/projects/${projectId}/feedback`, payload)),
};

export const projectsApi = {
  list: (params?: { status?: string; search?: string; archived?: boolean; page?: number; size?: number }) =>
    unwrap<PageResponse<ProjectSummary>>(apiClient.get('/projects', { params })),
  get: (id: number) => unwrap<ProjectSummary>(apiClient.get(`/projects/${id}`)),
  getDashboard: (id: number) => unwrap<Record<string, unknown>>(apiClient.get(`/projects/${id}/dashboard`)),
  create: (payload: Record<string, unknown>) => unwrap<ProjectSummary>(apiClient.post('/projects', payload)),
  update: (id: number, payload: Record<string, unknown>) =>
    unwrap<ProjectSummary>(apiClient.put(`/projects/${id}`, payload)),
  updateStatus: (id: number, status: string) =>
    unwrap<ProjectSummary>(apiClient.patch(`/projects/${id}/status`, { status })),
  archive: (id: number, archived: boolean) =>
    unwrap<ProjectSummary>(apiClient.patch(`/projects/${id}/archive`, { archived })),
  assignLeadership: (
    id: number,
    payload: { projectManagerId: number; technicalArchitectIds: number[] }
  ) => unwrap<ProjectSummary>(apiClient.put(`/projects/${id}/leadership`, payload)),
  addMember: (id: number, payload: { userId: number; teamId?: number; projectRole: string }) =>
    unwrap<void>(apiClient.post(`/projects/${id}/members`, payload)),
};

export const milestonesApi = {
  listByProject: (projectId: number) =>
    unwrap<Milestone[]>(apiClient.get(`/milestones/project/${projectId}`)),
  create: (payload: Record<string, unknown>) => unwrap<Milestone>(apiClient.post('/milestones', payload)),
  updateStatus: (id: number, status: string) =>
    unwrap<Milestone>(apiClient.patch(`/milestones/${id}/status`, { status })),
};

export const tasksApi = {
  list: (params?: Record<string, unknown>) =>
    unwrap<PageResponse<TaskItem>>(apiClient.get('/tasks', { params })),
  myTasks: () => unwrap<TaskItem[]>(apiClient.get('/tasks/my-tasks')),
  get: (id: number) => unwrap<TaskItem>(apiClient.get(`/tasks/${id}`)),
  create: (payload: Record<string, unknown>) => unwrap<TaskItem>(apiClient.post('/tasks', payload)),
  update: (id: number, payload: Record<string, unknown>) =>
    unwrap<TaskItem>(apiClient.put(`/tasks/${id}`, payload)),
  delete: (id: number) => unwrap<void>(apiClient.delete(`/tasks/${id}`)),
  moveKanban: (id: number, payload: { status: TaskStatus; kanbanOrder: number }) =>
    unwrap<TaskItem>(apiClient.patch(`/tasks/${id}/status`, payload)),
  updateProgress: (id: number, progressPercentage: number) =>
    unwrap<TaskItem>(apiClient.patch(`/tasks/${id}/progress`, { progressPercentage })),
  submitForReview: (id: number) => unwrap<TaskItem>(apiClient.post(`/tasks/${id}/submit`)),
  addSubtask: (taskId: number, payload: { title: string; assignedToId?: number }) =>
    unwrap<TaskItem>(apiClient.post(`/tasks/${taskId}/subtasks`, payload)),
  toggleSubtask: (subtaskId: number, completed: boolean) =>
    unwrap<void>(apiClient.patch(`/tasks/subtasks/${subtaskId}`, { completed })),
  addDependency: (taskId: number, dependsOnTaskId: number) =>
    unwrap<TaskItem>(apiClient.post(`/tasks/${taskId}/dependencies`, { dependsOnTaskId })),
  uploadAttachment: (taskId: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return unwrap<Record<string, unknown>>(
      apiClient.post(`/tasks/${taskId}/attachments`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  listAttachments: (taskId: number) =>
    unwrap<Array<Record<string, unknown>>>(apiClient.get(`/tasks/${taskId}/attachments`)),
};

export const approvalsApi = {
  pending: () => unwrap<Record<string, unknown>>(apiClient.get('/approvals/pending')),
  decideTask: (taskId: number, payload: { approved: boolean; remarks?: string }) =>
    unwrap<TaskItem>(apiClient.post(`/approvals/tasks/${taskId}/decide`, payload)),
  decideProjectStage: (
    projectId: number,
    payload: { stage: string; decision: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED'; remarks?: string }
  ) => unwrap<ProjectSummary>(apiClient.post(`/approvals/projects/${projectId}/stage-decide`, payload)),
};

export const collaborationApi = {
  listTaskComments: (taskId: number) =>
    unwrap<Array<Record<string, unknown>>>(apiClient.get(`/comments/tasks/${taskId}`)),
  addTaskComment: (taskId: number, payload: { content: string; parentCommentId?: number }) =>
    unwrap<Record<string, unknown>>(apiClient.post(`/comments/tasks/${taskId}`, payload)),
  listProjectDiscussions: (projectId: number) =>
    unwrap<Array<Record<string, unknown>>>(
      apiClient.get(`/collaboration/projects/${projectId}/discussions`)
    ),
  addProjectDiscussion: (projectId: number, payload: { content: string; parentId?: number }) =>
    unwrap<Record<string, unknown>>(
      apiClient.post(`/collaboration/projects/${projectId}/discussions`, payload)
    ),
  listProjectDocuments: (projectId: number) =>
    unwrap<Array<Record<string, unknown>>>(
      apiClient.get(`/collaboration/projects/${projectId}/documents`)
    ),
  uploadProjectDocument: (
    projectId: number,
    payload: { file: File; title: string; docType: string; clientVisible?: boolean }
  ) => {
    const fd = new FormData();
    fd.append('file', payload.file);
    fd.append('title', payload.title);
    fd.append('docType', payload.docType);
    fd.append('clientVisible', String(Boolean(payload.clientVisible)));
    return unwrap<Record<string, unknown>>(
      apiClient.post(`/collaboration/projects/${projectId}/documents`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  listAnnouncements: () => unwrap<Array<Record<string, unknown>>>(apiClient.get('/collaboration/announcements')),
  createAnnouncement: (payload: { title: string; content: string; scope: string; projectId?: number; teamId?: number; pinned?: boolean }) =>
    unwrap<Record<string, unknown>>(apiClient.post('/collaboration/announcements', payload)),
  listActivityLogs: (params?: { entityType?: string; page?: number; size?: number }) =>
    unwrap<PageResponse<Record<string, unknown>>>(apiClient.get('/collaboration/activity-logs', { params })),
};

export const timeApi = {
  myEntries: () => unwrap<Array<Record<string, unknown>>>(apiClient.get('/time-entries/my')),
  logManual: (payload: { taskId: number; hoursLogged: number; workDate: string; notes?: string }) =>
    unwrap<Record<string, unknown>>(apiClient.post('/time-entries/manual', payload)),
};

export const notificationsApi = {
  list: () => unwrap<NotificationItem[]>(apiClient.get('/notifications')),
  unreadCount: () => unwrap<{ count: number }>(apiClient.get('/notifications/unread-count')),
  markRead: (id: number) => unwrap<void>(apiClient.patch(`/notifications/${id}/read`)),
  markAllRead: () => unwrap<void>(apiClient.patch('/notifications/read-all')),
};

export const calendarApi = {
  events: (params?: { start?: string; end?: string; projectId?: number }) =>
    unwrap<CalendarEventItem[]>(apiClient.get('/calendar/events', { params })),
  createMeeting: (payload: Record<string, unknown>) =>
    unwrap<Record<string, unknown>>(apiClient.post('/calendar/meetings', payload)),
};

export const analyticsApi = {
  dashboard: () => unwrap<DashboardMetrics>(apiClient.get('/analytics/dashboard')),
  ceo: () => unwrap<Record<string, unknown>>(apiClient.get('/analytics/ceo')),
  pm: () => unwrap<Record<string, unknown>>(apiClient.get('/analytics/pm')),
  team: () => unwrap<Record<string, unknown>>(apiClient.get('/analytics/team')),
  personal: () => unwrap<Record<string, unknown>>(apiClient.get('/analytics/personal')),
};

export const reportsApi = {
  downloadProjectPdf: (projectId: number) =>
    apiClient.get(`/reports/projects/${projectId}/pdf`, { responseType: 'blob' }),
  downloadTasksCsv: () => apiClient.get('/reports/tasks/csv', { responseType: 'blob' }),
  downloadOrgMonthlyPdf: () => apiClient.get('/reports/organization/monthly/pdf', { responseType: 'blob' }),
};

export const aiApi = {
  status: () => unwrap<AiStatusResponse>(apiClient.get('/ai/status')),
  projectPlan: (payload: { idea: string; projectName?: string }) =>
    unwrap<AiResponsePayload<Record<string, unknown>>>(apiClient.post('/ai/project-plan', payload)),
  taskBreakdown: (payload: { projectId: number; requirement: string }) =>
    unwrap<AiResponsePayload<Record<string, unknown>>>(apiClient.post('/ai/task-breakdown', payload)),
  taskDescription: (payload: { title: string; context?: string }) =>
    unwrap<AiResponsePayload<{ description: string }>>(apiClient.post('/ai/task-description', payload)),
  risks: (projectId?: number) =>
    unwrap<AiResponsePayload<Record<string, unknown>>>(
      apiClient.get('/ai/risks', { params: projectId ? { projectId } : undefined })
    ),
  productivityInsights: () =>
    unwrap<AiResponsePayload<Record<string, unknown>>>(apiClient.get('/ai/productivity-insights')),
  projectSummary: (payload: { projectId: number; period: 'DAILY' | 'WEEKLY' | 'MONTHLY' }) =>
    unwrap<AiResponsePayload<Record<string, unknown>>>(apiClient.post('/ai/project-summary', payload)),
  priorityRecommendations: () =>
    unwrap<AiResponsePayload<Record<string, unknown>>>(apiClient.get('/ai/priority-recommendations')),
};

export const searchApi = {
  global: (q: string) => unwrap<Record<string, unknown[]>>(apiClient.get('/search', { params: { q } })),
};
