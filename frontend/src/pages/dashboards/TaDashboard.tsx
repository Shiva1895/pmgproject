import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Code2, Cpu, FileCode2, ShieldAlert } from 'lucide-react';
import { analyticsApi, projectsApi, tasksApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { KpiCard } from './KpiCard';

export const TaDashboard: React.FC = () => {
  const dashQ = useQuery({ queryKey: ['dashboard-metrics'], queryFn: analyticsApi.dashboard });
  const projectsQ = useQuery({ queryKey: ['ta-projects'], queryFn: () => projectsApi.list({ page: 0, size: 6 }) });
  const tasksQ = useQuery({ queryKey: ['ta-tasks'], queryFn: () => tasksApi.list({ page: 0, size: 8 }) });

  if (dashQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (dashQ.isError) return <ErrorState message={extractErrorMessage(dashQ.error)} onRetry={dashQ.refetch} />;

  const stats = dashQ.data?.stats || {};
  const techTasks = (tasksQ.data?.content || []).filter((t) => t.technicalTask || t.status === 'BLOCKED');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Technical Architect Console</h1>
          <p className="text-xs text-slate-500">
            System architecture governance, technical task reviews, cross-team alignment, and blocker resolution
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/collaboration"><Button variant="outline" size="sm">Architecture Docs</Button></Link>
          <Link to="/approvals"><Button size="sm">Technical Approvals</Button></Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Architected Projects" value={stats.assignedProjects ?? 0} icon={Cpu} tone="navy" />
        <KpiCard label="Technical Tasks" value={stats.technicalTasks ?? techTasks.length} icon={Code2} tone="violet" />
        <KpiCard label="Blocked Items" value={stats.blockedTasks ?? 0} icon={ShieldAlert} tone="red" />
        <KpiCard label="In Review" value={stats.inReviewTasks ?? 0} icon={FileCode2} tone="blue" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Assigned Architecture Scope</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(projectsQ.data?.content || []).map((p) => (
              <Link
                key={p.id}
                to={`/projects/${p.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 hover:border-violet-300 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-slate-500 truncate">{p.technologyStack || 'Stack pending definition'}</p>
                </div>
                <StatusBadge value={p.status} />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Technical Tasks & Blockers</CardTitle></CardHeader>
          <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
            {techTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No flagged technical tasks or blockers.</p>
            ) : (
              techTasks.map((t) => (
                <Link key={t.id} to={`/tasks/${t.id}`} className="flex items-center justify-between gap-2 py-3 hover:bg-slate-50 px-2 rounded-lg dark:hover:bg-slate-800/40">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <p className="text-xs text-slate-500">{t.taskKey} · {t.projectName}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge value={t.priority} />
                    <StatusBadge value={t.status} />
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
