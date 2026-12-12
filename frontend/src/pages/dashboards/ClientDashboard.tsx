import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, CheckCircle2, FolderKanban, Plus } from 'lucide-react';
import { analyticsApi, clientsApi, projectsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { KpiCard } from './KpiCard';

export const ClientDashboard: React.FC = () => {
  const dashQ = useQuery({ queryKey: ['dashboard-metrics'], queryFn: analyticsApi.dashboard });
  const projectsQ = useQuery({ queryKey: ['client-projects'], queryFn: () => projectsApi.list({ page: 0, size: 6 }) });
  const requestsQ = useQuery({ queryKey: ['client-requests'], queryFn: clientsApi.listRequests });

  if (dashQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (dashQ.isError) return <ErrorState message={extractErrorMessage(dashQ.error)} onRetry={dashQ.refetch} />;

  const stats = dashQ.data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Client Project Portal</h1>
          <p className="text-xs text-slate-500">
            Submit new project requests, monitor milestone delivery, and share deliverable feedback
          </p>
        </div>
        <Link to="/client-requests">
          <Button size="sm"><Plus className="h-3.5 w-3.5" /> Submit Project Request</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="My Projects" value={stats.assignedProjects ?? 0} icon={FolderKanban} tone="navy" />
        <KpiCard label="Completed Projects" value={stats.completedProjects ?? 0} icon={CheckCircle2} tone="green" />
        <KpiCard label="Submitted Requests" value={(requestsQ.data || []).length} icon={Briefcase} tone="blue" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>My Active Projects</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(projectsQ.data?.content || []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No active projects yet.</p>
            ) : (
              (projectsQ.data?.content || []).map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="block rounded-lg border border-slate-100 p-3 hover:border-blue-300 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{p.name}</p>
                    <StatusBadge value={p.status} />
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-1.5 rounded-full bg-[#2563EB]" style={{ width: `${p.progressPercentage}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">{p.progressPercentage}% complete</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Project Request Status</CardTitle></CardHeader>
          <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
            {(requestsQ.data || []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No project requests submitted yet.</p>
            ) : (
              (requestsQ.data || []).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-medium">{r.title}</p>
                    <p className="text-xs text-slate-500">{r.requestCode}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge value={r.priority} />
                    <StatusBadge value={r.status} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
