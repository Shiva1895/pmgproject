import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, ClipboardCheck, Users } from 'lucide-react';
import { analyticsApi, approvalsApi, teamsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { KpiCard } from './KpiCard';

export const TeamLeaderDashboard: React.FC = () => {
  const dashQ = useQuery({ queryKey: ['dashboard-metrics'], queryFn: analyticsApi.dashboard });
  const teamsQ = useQuery({ queryKey: ['teams-list'], queryFn: () => teamsApi.list() });
  const approvalsQ = useQuery({ queryKey: ['pending-approvals'], queryFn: approvalsApi.pending });

  if (dashQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (dashQ.isError) return <ErrorState message={extractErrorMessage(dashQ.error)} onRetry={dashQ.refetch} />;

  const stats = dashQ.data?.stats || {};
  const pendingTasks = ((approvalsQ.data?.tasks as Array<Record<string, unknown>>) || []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Team Leader Dashboard</h1>
          <p className="text-xs text-slate-500">
            Balance member workloads, distribute sprint tasks, and review submitted work
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/teams"><Button variant="outline" size="sm">Manage Teams</Button></Link>
          <Link to="/approvals"><Button size="sm">Review Queue ({pendingTasks.length})</Button></Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Team Tasks" value={stats.totalTasks ?? 0} icon={Users} tone="navy" />
        <KpiCard label="Awaiting Review" value={pendingTasks.length} icon={ClipboardCheck} tone="violet" />
        <KpiCard label="Completed" value={stats.completedTasks ?? 0} icon={CheckCircle2} tone="green" />
        <KpiCard label="Blocked" value={stats.blockedTasks ?? 0} icon={AlertCircle} tone="red" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Team Capacity Overview</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(teamsQ.data || []).map((team) => (
              <div key={team.id} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{team.name}</p>
                  <span className="text-xs text-slate-500">{team.departmentName}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Leader: {team.teamLeaderName || 'Unassigned'} · {team.memberCount} members
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submitted Tasks Pending Review</CardTitle>
            <Link to="/approvals" className="text-xs font-medium text-[#2563EB] hover:underline">Open Approval Center</Link>
          </CardHeader>
          <CardContent>
            {pendingTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No tasks awaiting review.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pendingTasks.slice(0, 6).map((t) => (
                  <Link
                    key={String(t.id)}
                    to={`/tasks/${t.id}`}
                    className="flex items-center justify-between py-2.5 hover:bg-slate-50 px-2 rounded-lg dark:hover:bg-slate-800/40"
                  >
                    <div>
                      <p className="text-sm font-medium">{String(t.title)}</p>
                      <p className="text-xs text-slate-500">{String(t.taskKey)}</p>
                    </div>
                    <StatusBadge value={String(t.status)} />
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
