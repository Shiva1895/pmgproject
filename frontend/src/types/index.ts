export type RoleName =
  | 'CEO'
  | 'PROJECT_MANAGER'
  | 'TECHNICAL_ARCHITECT'
  | 'TEAM_LEADER'
  | 'TEAM_MEMBER'
  | 'CLIENT';

export type ProjectStatus =
  | 'PLANNING'
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'UNDER_REVIEW'
  | 'COMPLETED'
  | 'CANCELLED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type TaskStatus =
  | 'BACKLOG'
  | 'TODO'
  | 'IN_PROGRESS'
  | 'IN_REVIEW'
  | 'BLOCKED'
  | 'COMPLETED';

export type MilestoneStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
  errors?: Record<string, string>;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface UserSummary {
  id: number;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  fullName: string;
  designation?: string;
  departmentId?: number;
  departmentName?: string;
  skills?: string[];
  phone?: string;
  avatarUrl?: string;
  roles: RoleName[];
  permissions: string[];
  active: boolean;
  suspended: boolean;
  emailVerified: boolean;
  lastLoginAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserSummary;
}

export interface Department {
  id: number;
  code: string;
  name: string;
  description?: string;
  headUserId?: number;
  headUserName?: string;
  teamCount: number;
  memberCount: number;
}

export interface TeamMemberInfo {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  designation?: string;
  avatarUrl?: string;
  memberRole: 'LEADER' | 'MEMBER';
  weeklyCapacityHours: number;
  assignedHours: number;
}

export interface Team {
  id: number;
  departmentId: number;
  departmentName: string;
  name: string;
  description?: string;
  teamLeaderId?: number;
  teamLeaderName?: string;
  active: boolean;
  memberCount: number;
  members: TeamMemberInfo[];
}

export interface ClientRequestItem {
  id: number;
  requestCode: string;
  clientId: number;
  clientName: string;
  title: string;
  description: string;
  businessGoals?: string;
  expectedBudget?: number;
  desiredDeadline?: string;
  priority: Priority;
  status:
    | 'SUBMITTED'
    | 'UNDER_CEO_REVIEW'
    | 'DISCUSSION_IN_PROGRESS'
    | 'APPROVED'
    | 'REJECTED'
    | 'CONVERTED_TO_PROJECT';
  reviewNotes?: string;
  convertedProjectId?: number;
  createdAt: string;
}

export interface ProjectSummary {
  id: number;
  projectKey: string;
  name: string;
  description: string;
  objectives?: string;
  projectCategory?: string;
  technologyStack?: string;
  estimatedBudget?: number;
  clientId?: number;
  clientName?: string;
  projectManagerId?: number;
  projectManagerName?: string;
  technicalArchitectId?: number;
  technicalArchitectName?: string;
  status: ProjectStatus;
  priority: Priority;
  startDate?: string;
  deadline?: string;
  progressPercentage: number;
  archived: boolean;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  healthStatus: 'HEALTHY' | 'AT_RISK' | 'CRITICAL';
  createdAt: string;
}

export interface Milestone {
  id: number;
  projectId: number;
  projectName?: string;
  title: string;
  description?: string;
  ownerId?: number;
  ownerName?: string;
  dueDate?: string;
  status: MilestoneStatus;
  progressPercentage: number;
  taskCount: number;
  completedTaskCount: number;
}

export interface SubtaskItem {
  id: number;
  title: string;
  completed: boolean;
  assignedToId?: number;
  assignedToName?: string;
  sortOrder: number;
}

export interface TaskItem {
  id: number;
  taskKey: string;
  projectId: number;
  projectKey: string;
  projectName: string;
  milestoneId?: number;
  milestoneTitle?: string;
  teamId?: number;
  teamName?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  progressPercentage: number;
  estimatedHours?: number;
  actualHours: number;
  startDate?: string;
  dueDate?: string;
  overdue: boolean;
  kanbanOrder: number;
  technicalTask: boolean;
  assignees: Array<{
    userId: number;
    fullName: string;
    avatarUrl?: string;
    assignmentType: 'PRIMARY' | 'COLLABORATOR';
  }>;
  subtasks: SubtaskItem[];
  dependencyIds: number[];
  commentCount: number;
  attachmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: number;
  category: string;
  title: string;
  message: string;
  referenceType?: string;
  referenceId?: number;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface CalendarEventItem {
  id: string;
  sourceId: number;
  type: 'TASK_DEADLINE' | 'MILESTONE' | 'MEETING';
  title: string;
  start: string;
  end?: string;
  projectId?: number;
  projectName?: string;
  status?: string;
  priority?: Priority;
  meetingLink?: string;
}

export interface AiStatusResponse {
  configured: boolean;
  provider: string;
  model?: string;
  mode: 'LIVE_AI' | 'FALLBACK_HEURISTIC';
  message: string;
}

export interface AiResponsePayload<T> {
  aiGenerated: boolean;
  fallback: boolean;
  provider: string;
  generatedAt: string;
  notice: string;
  result: T;
}

export interface DashboardMetrics {
  role: RoleName;
  stats: Record<string, number>;
  charts: Record<string, Array<{ name: string; value: number; secondary?: number }>>;
  highlights: Array<{ title: string; subtitle: string; status: string; path?: string }>;
}
