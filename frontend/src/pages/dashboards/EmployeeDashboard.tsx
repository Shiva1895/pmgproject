import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, ListTodo } from 'lucide-react';
import { analyticsApi, tasksApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDate } from '@/utils/cn';
import { KpiCard } from './KpiCard';

export const EmployeeDashboard: React.FC = () => {
  const dashQ = useQuery({ queryKey: ['dashboard-metrics'], queryFn: analyticsApi.dashboard });
  const myTasksQ = useQuery({ queryKey: ['my-tasks'], queryFn: tasksApi.myTasks });

  if (dashQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (dashQ.isError) return <ErrorState message={extractErrorMessage(dashQ.error)} onRetry={dashQ.refetch} />;

  const stats = dashQ.data?.stats || {};
  const tasks = myTasksQ.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">My Developer Workspace</h1>
          <p className="text-xs text-slate-500">
            Personal task queue, active deadlines, logged hours, and productivity metrics
          </p>
        </div>
        <Link to="/tasks"><Button size="sm">Open Kanban Board</Button></Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Assigned Tasks" value={stats.assignedTasks ?? tasks.length} icon={ListTodo} tone="blue" />
        <KpiCard label="Completed" value={stats.completedTasks ?? 0} icon={CheckCircle2} tone="green" />
        <KpiCard label="Hours Logged" value={stats.loggedHours ?? 0} icon={Clock} tone="violet" />
        <KpiCard label="Overdue" value={stats.overdueTasks ?? 0} icon={AlertTriangle} tone="red" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Assigned Tasks</CardTitle>
          <Link to="/tasks" className="text-xs font-medium text-[#2563EB] hover:underline">View all</Link>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No tasks assigned to you yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tasks.map((task) => (
                <Link
                  key={task.id}
                  to={`/tasks/${task.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      <span className="font-mono text-xs text-slate-400 mr-2">{task.taskKey}</span>
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {task.projectName} · Due {formatDate(task.dueDate)} · {task.progressPercentage}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge value={task.priority} />
                    <StatusBadge value={task.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
