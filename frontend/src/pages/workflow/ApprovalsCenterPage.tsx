import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import { approvalsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';

export const ApprovalsCenterPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();

  const pendingQ = useQuery({ queryKey: ['pending-approvals'], queryFn: approvalsApi.pending });

  const decideTaskMut = useMutation({
    mutationFn: ({ id, approved }: { id: number; approved: boolean }) =>
      approvalsApi.decideTask(id, { approved }),
    onSuccess: () => {
      showToast('Task decision recorded', 'success');
      qc.invalidateQueries({ queryKey: ['pending-approvals'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (pendingQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (pendingQ.isError) return <ErrorState message={extractErrorMessage(pendingQ.error)} onRetry={pendingQ.refetch} />;

  const tasks = (pendingQ.data?.tasks as Array<Record<string, unknown>>) || [];
  const projects = (pendingQ.data?.projects as Array<Record<string, unknown>>) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#172554] dark:text-white">Approval Center</h1>
        <p className="text-xs text-slate-500">Review submitted tasks, technical deliverables, and project completion gates</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Tasks Pending Review ({tasks.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {tasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No tasks awaiting your review.</p>
            ) : (
              tasks.map((t) => (
                <div key={String(t.id)} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                  <div>
                    <Link to={`/tasks/${t.id}`} className="text-sm font-medium hover:text-[#2563EB]">
                      {String(t.title)}
                    </Link>
                    <p className="text-xs text-slate-500">{String(t.taskKey)} · {String(t.projectName || '')}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="success" onClick={() => decideTaskMut.mutate({ id: Number(t.id), approved: true })}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => decideTaskMut.mutate({ id: Number(t.id), approved: false })}>
                      <XCircle className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Projects Pending Sign-Off ({projects.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {projects.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No projects awaiting sign-off.</p>
            ) : (
              projects.map((p) => (
                <Link
                  key={String(p.id)}
                  to={`/projects/${p.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:border-blue-300 dark:border-slate-800"
                >
                  <div>
                    <p className="text-sm font-medium">{String(p.name)}</p>
                    <p className="text-xs text-slate-500">{String(p.projectKey)}</p>
                  </div>
                  <StatusBadge value={String(p.status)} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
