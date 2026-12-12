import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Clock, MessageSquare, Paperclip, Send, CheckCircle2, XCircle } from 'lucide-react';
import { approvalsApi, collaborationApi, tasksApi, timeApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDate, formatDateTime } from '@/utils/cn';

export const TaskDetailsPage: React.FC = () => {
  const { id } = useParams();
  const taskId = Number(id);
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [commentText, setCommentText] = useState('');
  const [hours, setHours] = useState('1.5');
  const [workNotes, setWorkNotes] = useState('');

  const taskQ = useQuery({ queryKey: ['task', taskId], queryFn: () => tasksApi.get(taskId) });
  const commentsQ = useQuery({ queryKey: ['task-comments', taskId], queryFn: () => collaborationApi.listTaskComments(taskId) });
  const attachQ = useQuery({ queryKey: ['task-attachments', taskId], queryFn: () => tasksApi.listAttachments(taskId) });

  const refreshTask = () => {
    qc.invalidateQueries({ queryKey: ['task', taskId] });
    qc.invalidateQueries({ queryKey: ['tasks-workspace'] });
  };

  const progressMut = useMutation({
    mutationFn: (pct: number) => tasksApi.updateProgress(taskId, pct),
    onSuccess: refreshTask,
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const submitMut = useMutation({
    mutationFn: () => tasksApi.submitForReview(taskId),
    onSuccess: () => {
      showToast('Task submitted for review', 'success');
      refreshTask();
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const decideMut = useMutation({
    mutationFn: (approved: boolean) => approvalsApi.decideTask(taskId, { approved }),
    onSuccess: (_, approved) => {
      showToast(approved ? 'Task approved & completed' : 'Task returned for rework', 'success');
      refreshTask();
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const subtaskMut = useMutation({
    mutationFn: () => tasksApi.addSubtask(taskId, { title: subtaskTitle }),
    onSuccess: () => {
      setSubtaskTitle('');
      refreshTask();
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const commentMut = useMutation({
    mutationFn: () => collaborationApi.addTaskComment(taskId, { content: commentText }),
    onSuccess: () => {
      setCommentText('');
      qc.invalidateQueries({ queryKey: ['task-comments', taskId] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const logTimeMut = useMutation({
    mutationFn: () =>
      timeApi.logManual({
        taskId,
        hoursLogged: Number(hours),
        workDate: new Date().toISOString().slice(0, 10),
        notes: workNotes,
      }),
    onSuccess: () => {
      showToast('Working hours logged', 'success');
      setWorkNotes('');
      refreshTask();
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await tasksApi.uploadAttachment(taskId, file);
      showToast('Attachment uploaded', 'success');
      qc.invalidateQueries({ queryKey: ['task-attachments', taskId] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (taskQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (taskQ.isError || !taskQ.data) {
    return <ErrorState message={extractErrorMessage(taskQ.error, 'Task not found')} onRetry={taskQ.refetch} />;
  }

  const t = taskQ.data;
  const comments = commentsQ.data || [];
  const attachments = attachQ.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#2563EB]">{t.taskKey}</span>
            <StatusBadge value={t.status} />
            <PriorityBadge value={t.priority} />
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-[#172554] dark:text-white">{t.title}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Project: {t.projectName} · Due {formatDate(t.dueDate)} · Est {t.estimatedHours ?? 0}h / Actual {t.actualHours}h
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {t.status !== 'IN_REVIEW' && t.status !== 'COMPLETED' && (
            <Button size="sm" onClick={() => submitMut.mutate()} isLoading={submitMut.isPending}>
              Submit for Review
            </Button>
          )}
          {t.status === 'IN_REVIEW' && hasRole('CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER') && (
            <>
              <Button size="sm" variant="success" onClick={() => decideMut.mutate(true)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </Button>
              <Button size="sm" variant="danger" onClick={() => decideMut.mutate(false)}>
                <XCircle className="h-3.5 w-3.5" /> Request Rework
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader><CardTitle>Description & Progress</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-700 dark:text-slate-300">{t.description || 'No description provided.'}</p>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span>Progress Percentage</span>
                  <span className="font-bold">{t.progressPercentage}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={t.progressPercentage}
                  onChange={(e) => progressMut.mutate(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><CheckSquare className="h-4 w-4 text-[#2563EB]" /> Subtasks</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input value={subtaskTitle} onChange={(e) => setSubtaskTitle(e.target.value)} placeholder="Add subtask..." className="flex-1" />
                <Button size="sm" onClick={() => subtaskTitle.trim() && subtaskMut.mutate()}>Add</Button>
              </div>
              {t.subtasks.map((s) => (
                <label key={s.id} className="flex items-center gap-2.5 rounded-lg border border-slate-100 p-2.5 text-xs dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={s.completed}
                    onChange={async (e) => {
                      await tasksApi.toggleSubtask(s.id, e.target.checked);
                      refreshTask();
                    }}
                  />
                  <span className={s.completed ? 'line-through text-slate-400' : ''}>{s.title}</span>
                </label>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-[#7C3AED]" /> Comments</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment or @mention..."
                  className="flex-1 h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900"
                />
                <Button size="sm" onClick={() => commentText.trim() && commentMut.mutate()}><Send className="h-3.5 w-3.5" /></Button>
              </div>
              <div className="space-y-2.5">
                {comments.map((c) => (
                  <div key={String(c.id)} className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900">
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{String(c.authorName || 'User')}</span>
                      <span>{formatDateTime(String(c.createdAt || ''))}</span>
                    </div>
                    <p>{String(c.content)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4 text-emerald-600" /> Log Working Hours</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input label="Hours" type="number" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} />
              <Input label="Work Notes" value={workNotes} onChange={(e) => setWorkNotes(e.target.value)} placeholder="Completed API integration" />
              <Button size="sm" className="w-full" onClick={() => logTimeMut.mutate()} isLoading={logTimeMut.isPending}>
                Record Time Entry
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Paperclip className="h-4 w-4 text-slate-500" /> Attachments</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <input type="file" onChange={uploadFile} className="text-xs w-full" />
              {attachments.map((a) => (
                <div key={String(a.id)} className="flex items-center justify-between text-xs border-b border-slate-100 py-1.5 dark:border-slate-800">
                  <span className="truncate">{String(a.originalFilename)}</span>
                  <a href={`/api/v1/tasks/attachments/${a.id}/download`} className="text-[#2563EB] hover:underline">
                    Download
                  </a>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
