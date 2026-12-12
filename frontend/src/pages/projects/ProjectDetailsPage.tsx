import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Edit3, FileText, Flag, MessageSquare, Plus, Send } from 'lucide-react';
import { approvalsApi, collaborationApi, milestonesApi, projectsApi, tasksApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDate, formatDateTime } from '@/utils/cn';

export const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams();
  const projectId = Number(id);
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [msOpen, setMsOpen] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msDue, setMsDue] = useState('');
  const [discussionText, setDiscussionText] = useState('');

  const projectQ = useQuery({ queryKey: ['project', projectId], queryFn: () => projectsApi.get(projectId) });
  const milestonesQ = useQuery({ queryKey: ['project-milestones', projectId], queryFn: () => milestonesApi.listByProject(projectId) });
  const tasksQ = useQuery({ queryKey: ['project-tasks', projectId], queryFn: () => tasksApi.list({ projectId, page: 0, size: 50 }) });
  const discussionsQ = useQuery({ queryKey: ['project-discussions', projectId], queryFn: () => collaborationApi.listProjectDiscussions(projectId) });
  const docsQ = useQuery({ queryKey: ['project-docs', projectId], queryFn: () => collaborationApi.listProjectDocuments(projectId) });

  const addMilestoneMut = useMutation({
    mutationFn: () => milestonesApi.create({ projectId, title: msTitle, dueDate: msDue || undefined }),
    onSuccess: () => {
      showToast('Milestone added', 'success');
      setMsTitle('');
      setMsDue('');
      setMsOpen(false);
      qc.invalidateQueries({ queryKey: ['project-milestones', projectId] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const addDiscussionMut = useMutation({
    mutationFn: () => collaborationApi.addProjectDiscussion(projectId, { content: discussionText }),
    onSuccess: () => {
      setDiscussionText('');
      qc.invalidateQueries({ queryKey: ['project-discussions', projectId] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const stageDecideMut = useMutation({
    mutationFn: ({ stage, decision }: { stage: string; decision: 'APPROVED' | 'CHANGES_REQUESTED' }) =>
      approvalsApi.decideProjectStage(projectId, { stage, decision }),
    onSuccess: () => {
      showToast('Project workflow stage recorded', 'success');
      qc.invalidateQueries({ queryKey: ['project', projectId] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (projectQ.isLoading) return <LoadingSkeleton rows={5} />;
  if (projectQ.isError || !projectQ.data) {
    return <ErrorState message={extractErrorMessage(projectQ.error, 'Project not found')} onRetry={projectQ.refetch} />;
  }

  const p = projectQ.data;
  const milestones = milestonesQ.data || [];
  const tasks = tasksQ.data?.content || [];
  const discussions = discussionsQ.data || [];
  const docs = docsQ.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#2563EB]">{p.projectKey}</span>
            <StatusBadge value={p.status} />
            <PriorityBadge value={p.priority} />
            <StatusBadge value={p.healthStatus} />
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-[#172554] dark:text-white">{p.name}</h1>
          <p className="mt-1 text-xs text-slate-500">
            PM: {p.projectManagerName || 'Unassigned'} · TA: {p.technicalArchitectName || 'Unassigned'} · Deadline {formatDate(p.deadline)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hasRole('CEO', 'PROJECT_MANAGER') && (
            <Link to={`/projects/${p.id}/edit`}>
              <Button variant="outline" size="sm"><Edit3 className="h-3.5 w-3.5" /> Edit Project</Button>
            </Link>
          )}
          {hasRole('TECHNICAL_ARCHITECT') && (
            <Button
              variant="violet"
              size="sm"
              onClick={() => stageDecideMut.mutate({ stage: 'PM_TA_DELIVERABLE_REVIEW', decision: 'APPROVED' })}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> TA Sign-Off
            </Button>
          )}
          {hasRole('CEO') && p.status !== 'COMPLETED' && (
            <Button
              variant="success"
              size="sm"
              onClick={() => stageDecideMut.mutate({ stage: 'CEO_COMPLETION_APPROVAL', decision: 'APPROVED' })}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Approve Completion
            </Button>
          )}
        </div>
      </div>

      {/* Summary & Progress */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Project Overview & Objectives</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <p>{p.description}</p>
            {p.objectives && (
              <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900">
                <span className="font-semibold block mb-1">Objectives</span>
                {p.objectives}
              </div>
            )}
            {p.technologyStack && (
              <p className="text-xs text-slate-500">
                <strong className="text-slate-700 dark:text-slate-200">Tech Stack:</strong> {p.technologyStack}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Execution Health</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Overall Progress</span>
              <span className="font-bold text-slate-900 dark:text-white">{p.progressPercentage}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-2 rounded-full bg-[#2563EB]" style={{ width: `${p.progressPercentage}%` }} />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 text-center">
              <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                <p className="text-base font-bold">{p.totalTasks}</p>
                <p className="text-[11px] text-slate-500">Tasks</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-950/40">
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">{p.completedTasks}</p>
                <p className="text-[11px] text-emerald-600">Done</p>
              </div>
              <div className="rounded-lg bg-red-50 p-2 dark:bg-red-950/40">
                <p className="text-base font-bold text-red-700 dark:text-red-300">{p.overdueTasks}</p>
                <p className="text-[11px] text-red-600">Overdue</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Milestones & Tasks */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Flag className="h-4 w-4 text-[#2563EB]" /> Milestones</CardTitle>
            {hasRole('CEO', 'PROJECT_MANAGER') && (
              <Button size="sm" variant="outline" onClick={() => setMsOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Add Milestone
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {milestones.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No milestones defined yet.</p>
            ) : (
              milestones.map((m) => (
                <div key={m.id} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{m.title}</p>
                    <StatusBadge value={m.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Due {formatDate(m.dueDate)} · {m.completedTaskCount}/{m.taskCount} tasks ({m.progressPercentage}%)
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project Tasks</CardTitle>
            <Link to={`/tasks?projectId=${projectId}`} className="text-xs font-medium text-[#2563EB] hover:underline">
              Open in Kanban →
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
            {tasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No tasks created for this project yet.</p>
            ) : (
              tasks.slice(0, 8).map((t) => (
                <Link key={t.id} to={`/tasks/${t.id}`} className="flex items-center justify-between gap-2 py-2.5 hover:bg-slate-50 px-2 rounded-lg dark:hover:bg-slate-800/40">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <p className="text-xs text-slate-500">{t.taskKey} · Due {formatDate(t.dueDate)}</p>
                  </div>
                  <StatusBadge value={t.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Discussions & Documents */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-[#7C3AED]" /> Project Discussions</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <input
                value={discussionText}
                onChange={(e) => setDiscussionText(e.target.value)}
                placeholder="Post an update or @mention a teammate..."
                className="flex-1 h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900"
              />
              <Button size="sm" onClick={() => discussionText.trim() && addDiscussionMut.mutate()} isLoading={addDiscussionMut.isPending}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {discussions.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-4">No discussion threads yet.</p>
              ) : (
                discussions.map((d) => (
                  <div key={String(d.id)} className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900">
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{String(d.authorName || 'Member')}</span>
                      <span>{formatDateTime(String(d.createdAt || ''))}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{String(d.content)}</p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-emerald-600" /> Project & Architecture Documents</CardTitle>
            <Link to="/collaboration" className="text-xs font-medium text-[#2563EB] hover:underline">Upload</Link>
          </CardHeader>
          <CardContent>
            {docs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No project documents uploaded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {docs.map((doc) => (
                  <div key={String(doc.id)} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-medium">{String(doc.title)}</p>
                      <p className="text-slate-500">{String(doc.docType)} · {String(doc.originalFilename)}</p>
                    </div>
                    <a
                      href={`/api/v1/collaboration/documents/${doc.id}/download`}
                      className="text-[#2563EB] font-medium hover:underline"
                    >
                      Download
                    </a>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal open={msOpen} onClose={() => setMsOpen(false)} title="Create Project Milestone" size="md">
        <div className="space-y-4">
          <Input label="Milestone Title" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} placeholder="Beta Release & Security Audit" />
          <Input label="Target Due Date" type="date" value={msDue} onChange={(e) => setMsDue(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMsOpen(false)}>Cancel</Button>
            <Button onClick={() => msTitle.trim() && addMilestoneMut.mutate()} isLoading={addMilestoneMut.isPending}>Save Milestone</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
