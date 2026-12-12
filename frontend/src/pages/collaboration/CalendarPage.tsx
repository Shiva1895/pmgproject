import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar as CalIcon, Plus } from 'lucide-react';
import { calendarApi, projectsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDateTime } from '@/utils/cn';

export const CalendarPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [mode, setMode] = useState<'MONTH' | 'WEEK' | 'DAY'>('MONTH');
  const [projectId, setProjectId] = useState('');
  const [meetOpen, setMeetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [meetProjId, setMeetProjId] = useState('');

  const eventsQ = useQuery({
    queryKey: ['calendar-events', projectId],
    queryFn: () => calendarApi.events(projectId ? { projectId: Number(projectId) } : undefined),
  });
  const projectsQ = useQuery({ queryKey: ['projects-cal'], queryFn: () => projectsApi.list({ page: 0, size: 50 }) });

  const createMeetMut = useMutation({
    mutationFn: () =>
      calendarApi.createMeeting({
        title,
        projectId: meetProjId ? Number(meetProjId) : undefined,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      }),
    onSuccess: () => {
      showToast('Meeting scheduled', 'success');
      setMeetOpen(false);
      setTitle('');
      qc.invalidateQueries({ queryKey: ['calendar-events'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (eventsQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (eventsQ.isError) return <ErrorState message={extractErrorMessage(eventsQ.error)} onRetry={eventsQ.refetch} />;

  const now = new Date();
  const events = (eventsQ.data || []).filter((ev) => {
    if (mode === 'DAY') {
      return new Date(ev.start).toDateString() === now.toDateString();
    }
    if (mode === 'WEEK') {
      const diff = (new Date(ev.start).getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return diff >= -1 && diff <= 7;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white flex items-center gap-2">
            <CalIcon className="h-5 w-5 text-[#2563EB]" /> Calendar & Deadlines
          </h1>
          <p className="text-xs text-slate-500">Task deadlines, project milestones, and team meetings</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            {(['MONTH', 'WEEK', 'DAY'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${mode === m ? 'bg-[#172554] text-white' : ''}`}
              >
                {m}
              </button>
            ))}
          </div>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">All Projects</option>
            {(projectsQ.data?.content || []).map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {hasRole('CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER') && (
            <Button size="sm" onClick={() => setMeetOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Schedule Meeting
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="pt-5 divide-y divide-slate-100 dark:divide-slate-800">
          {events.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No scheduled events in this {mode.toLowerCase()} view.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={ev.type === 'MILESTONE' ? 'violet' : ev.type === 'MEETING' ? 'green' : 'blue'}>
                      {ev.type.replace('_', ' ')}
                    </Badge>
                    <p className="text-sm font-medium">{ev.title}</p>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {ev.projectName || 'Organization'} · {formatDateTime(ev.start)}
                  </p>
                </div>
                {ev.status && <StatusBadge value={ev.status} />}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal open={meetOpen} onClose={() => setMeetOpen(false)} title="Schedule Meeting" size="md">
        <div className="space-y-4">
          <Input label="Meeting Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Architecture Review Sync" />
          <Select label="Project (Optional)" value={meetProjId} onChange={(e) => setMeetProjId(e.target.value)}>
            <option value="">Organization-wide</option>
            {(projectsQ.data?.content || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Input label="Start Time" type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          <Input label="End Time" type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMeetOpen(false)}>Cancel</Button>
            <Button onClick={() => title && startTime && endTime && createMeetMut.mutate()} isLoading={createMeetMut.isPending}>
              Schedule
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
