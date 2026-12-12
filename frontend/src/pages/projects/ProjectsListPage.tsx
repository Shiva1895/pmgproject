import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Archive, FolderKanban, Plus, Search } from 'lucide-react';
import { projectsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDate } from '@/utils/cn';

export const ProjectsListPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [archived, setArchived] = useState(false);

  const query = useQuery({
    queryKey: ['projects', { search, status, archived }],
    queryFn: () => projectsApi.list({ search: search || undefined, status: status || undefined, archived, page: 0, size: 30 }),
  });

  const archiveMut = useMutation({
    mutationFn: ({ id, next }: { id: number; next: boolean }) => projectsApi.archive(id, next),
    onSuccess: () => {
      showToast('Project archive state updated', 'success');
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const projects = query.data?.content || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Projects</h1>
          <p className="text-xs text-slate-500">Manage active initiatives, leadership assignments, milestones, and health</p>
        </div>
        {hasRole('CEO') && (
          <Link to="/projects/new">
            <Button size="sm"><Plus className="h-3.5 w-3.5" /> Create Project</Button>
          </Link>
        )}
      </div>

      <Card>
        <CardContent className="pt-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by project name or key..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">All Statuses</option>
            {['PLANNING', 'NOT_STARTED', 'IN_PROGRESS', 'ON_HOLD', 'UNDER_REVIEW', 'COMPLETED', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} className="rounded" />
            Show Archived
          </label>
        </CardContent>
      </Card>

      {query.isLoading && <LoadingSkeleton rows={4} />}
      {query.isError && <ErrorState message={extractErrorMessage(query.error)} onRetry={query.refetch} />}
      {!query.isLoading && !query.isError && projects.length === 0 && (
        <EmptyState
          title="No projects match your filter"
          description="Projects assigned to your role or created by leadership will appear here."
          icon={<FolderKanban className="h-6 w-6" />}
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((p) => (
          <Card key={p.id} className="flex flex-col justify-between hover:border-blue-300 transition-colors dark:hover:border-blue-800">
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-[#2563EB]">{p.projectKey}</span>
                  <Link to={`/projects/${p.id}`} className="block text-base font-semibold text-slate-900 hover:text-[#2563EB] truncate dark:text-white">
                    {p.name}
                  </Link>
                </div>
                <StatusBadge value={p.status} />
              </div>
              <p className="text-xs text-slate-600 line-clamp-2 dark:text-slate-400">{p.description}</p>
              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge value={p.priority} />
                <StatusBadge value={p.healthStatus} />
                {p.projectCategory && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {p.projectCategory}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Progress ({p.completedTasks}/{p.totalTasks} tasks)</span>
                  <span className="font-medium">{p.progressPercentage}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-1.5 rounded-full bg-[#2563EB]" style={{ width: `${p.progressPercentage}%` }} />
                </div>
              </div>
              <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500 dark:border-slate-800">
                <span>PM: {p.projectManagerName || 'Unassigned'}</span>
                <span>Due {formatDate(p.deadline)}</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <Link to={`/projects/${p.id}`} className="text-xs font-medium text-[#2563EB] hover:underline">
                  Open Dashboard →
                </Link>
                {hasRole('CEO') && (
                  <button
                    onClick={() => archiveMut.mutate({ id: p.id, next: !p.archived })}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <Archive className="h-3.5 w-3.5" /> {p.archived ? 'Restore' : 'Archive'}
                  </button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
