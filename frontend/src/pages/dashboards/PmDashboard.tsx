import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, FolderKanban, ListChecks } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analyticsApi, projectsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { KpiCard } from './KpiCard';

export const PmDashboard: React.FC = () => {
  const dashQ = useQuery({ queryKey: ['dashboard-metrics'], queryFn: analyticsApi.dashboard });
  const projectsQ = useQuery({
    queryKey: ['pm-projects'],
    queryFn: () => projectsApi.list({ page: 0, size: 8 }),
  });

  if (dashQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (dashQ.isError) return <ErrorState message={extractErrorMessage(dashQ.error)} onRetry={dashQ.refetch} />;

  const stats = dashQ.data?.stats || {};
  const tasksByStatus = dashQ.data?.charts?.tasksByStatus || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Project Manager Workspace</h1>
          <p className="text-xs text-slate-500">
            Track assigned projects, milestone velocity, team workload, and deliverable reviews
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/approvals"><Button variant="outline" size="sm">Review Deliverables</Button></Link>
          <Link to="/tasks"><Button size="sm">Open Task Board</Button></Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Assigned Projects" value={stats.assignedProjects ?? 0} icon={FolderKanban} tone="navy" />
        <KpiCard label="Total Tasks" value={stats.totalTasks ?? 0} icon={ListChecks} tone="blue" />
        <KpiCard label="Completed Tasks" value={stats.completedTasks ?? 0} icon={CheckCircle2} tone="green" />
        <KpiCard label="Overdue Tasks" value={stats.overdueTasks ?? 0} icon={AlertTriangle} tone="red" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Tasks Across Lifecycle Stages</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tasksByStatus}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" name="Tasks" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Managed Projects Health</CardTitle>
            <Link to="/projects" className="text-xs font-medium text-[#2563EB] hover:underline">Manage all</Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {(projectsQ.data?.content || []).map((p) => (
              <Link
                key={p.id}
                to={`/projects/${p.id}`}
                className="block rounded-lg border border-slate-100 p-3 hover:border-blue-300 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <StatusBadge value={p.healthStatus} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{p.completedTasks}/{p.totalTasks} tasks done</span>
                  <span>{p.progressPercentage}%</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-1.5 rounded-full bg-[#2563EB]" style={{ width: `${p.progressPercentage}%` }} />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
