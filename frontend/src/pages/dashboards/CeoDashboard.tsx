import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  FolderKanban,
  Plus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi, clientsApi, projectsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDate } from '@/utils/cn';
import { KpiCard } from './KpiCard';

const PIE_COLORS = ['#2563EB', '#16A34A', '#F59E0B', '#DC2626', '#7C3AED', '#64748B'];

export const CeoDashboard: React.FC = () => {
  const dashQ = useQuery({ queryKey: ['dashboard-metrics'], queryFn: analyticsApi.dashboard });
  const projectsQ = useQuery({
    queryKey: ['ceo-projects'],
    queryFn: () => projectsApi.list({ page: 0, size: 6 }),
  });
  const requestsQ = useQuery({ queryKey: ['client-requests'], queryFn: clientsApi.listRequests });

  if (dashQ.isLoading) return <LoadingSkeleton rows={5} />;
  if (dashQ.isError) return <ErrorState message={extractErrorMessage(dashQ.error)} onRetry={dashQ.refetch} />;

  const stats = dashQ.data?.stats || {};
  const statusChart = dashQ.data?.charts?.projectsByStatus || [];
  const deptChart = dashQ.data?.charts?.departmentWorkload || [];
  const pendingRequests = (requestsQ.data || []).filter(
    (r) => r.status === 'SUBMITTED' || r.status === 'UNDER_CEO_REVIEW' || r.status === 'DISCUSSION_IN_PROGRESS'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Executive Command Dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organization-wide project health, client intake, approvals, and department performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/admin/users">
            <Button variant="outline" size="sm">Manage Employees</Button>
          </Link>
          <Link to="/projects/new">
            <Button size="sm"><Plus className="h-3.5 w-3.5" /> New Project</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Projects" value={stats.totalProjects ?? 0} hint={`${stats.activeProjects ?? 0} active`} icon={FolderKanban} tone="navy" />
        <KpiCard label="Completed Projects" value={stats.completedProjects ?? 0} hint={`${stats.delayedProjects ?? 0} delayed`} icon={CheckCircle2} tone="green" />
        <KpiCard label="Total Employees" value={stats.totalEmployees ?? 0} hint={`${stats.totalDepartments ?? 7} departments`} icon={Users} tone="blue" />
        <KpiCard label="Overdue Tasks" value={stats.overdueTasks ?? 0} hint={`${stats.pendingApprovals ?? 0} approvals waiting`} icon={AlertTriangle} tone="red" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Projects by Status</CardTitle></CardHeader>
          <CardContent className="h-64">
            {statusChart.length === 0 ? (
              <EmptyState title="No project data" description="Create or approve a project to see status distribution." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusChart} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {statusChart.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Department Task Distribution</CardTitle></CardHeader>
          <CardContent className="h-64">
            {deptChart.length === 0 ? (
              <EmptyState title="No team tasks yet" description="Assign tasks to department teams to view performance." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptChart}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Active Tasks" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#7C3AED]" /> Pending Client Requests
            </CardTitle>
            <Link to="/client-requests" className="text-xs font-medium text-[#2563EB] hover:underline">
              Review all
            </Link>
          </CardHeader>
          <CardContent>
            {pendingRequests.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No pending client requests.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pendingRequests.slice(0, 5).map((req) => (
                  <div key={req.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{req.title}</p>
                      <p className="text-xs text-slate-500">
                        {req.requestCode} · {req.clientName} · Due {formatDate(req.desiredDeadline)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge value={req.priority} />
                      <StatusBadge value={req.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Organization Projects</CardTitle>
            <Link to="/projects" className="text-xs font-medium text-[#2563EB] hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {(projectsQ.data?.content || []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No projects found.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(projectsQ.data?.content || []).map((p) => (
                  <Link
                    key={p.id}
                    to={`/projects/${p.id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50/70 rounded-lg px-2 dark:hover:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        <span className="font-mono text-xs text-slate-400 mr-2">{p.projectKey}</span>
                        {p.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        PM: {p.projectManagerName || 'Unassigned'} · {p.progressPercentage}% complete
                      </p>
                    </div>
                    <StatusBadge value={p.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
