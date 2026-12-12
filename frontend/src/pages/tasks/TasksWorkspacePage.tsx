import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar as CalIcon, Kanban, List, Plus, AlertCircle } from 'lucide-react';
import { projectsApi, tasksApi, usersApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { TaskItem, TaskStatus } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { cn, formatDate } from '@/utils/cn';

const COLUMNS: Array<{ id: TaskStatus; label: string; dot: string }> = [
  { id: 'BACKLOG', label: 'Backlog', dot: 'bg-slate-400' },
  { id: 'TODO', label: 'To Do', dot: 'bg-blue-500' },
  { id: 'IN_PROGRESS', label: 'In Progress', dot: 'bg-amber-500' },
  { id: 'IN_REVIEW', label: 'In Review', dot: 'bg-violet-600' },
  { id: 'BLOCKED', label: 'Blocked', dot: 'bg-red-600' },
  { id: 'COMPLETED', label: 'Completed', dot: 'bg-emerald-600' },
];

const KanbanCard: React.FC<{ task: TaskItem }> = ({ task }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `task-${task.id}`,
    data: { task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'cursor-grab active:cursor-grabbing rounded-lg border border-slate-200 bg-white p-3 shadow-sm hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900',
        isDragging && 'opacity-60 ring-2 ring-[#2563EB]'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold text-slate-400">{task.taskKey}</span>
        <PriorityBadge value={task.priority} />
      </div>
      <Link
        to={`/tasks/${task.id}`}
        onClick={(e) => e.stopPropagation()}
        className="mt-1.5 block text-xs font-semibold text-slate-900 hover:text-[#2563EB] dark:text-slate-100"
      >
        {task.title}
      </Link>
      <div className="mt-2 h-1 rounded-full bg-slate-100 dark:bg-slate-800">
        <div className="h-1 rounded-full bg-[#2563EB]" style={{ width: `${task.progressPercentage}%` }} />
      </div>
      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
        <span className={cn(task.overdue && 'font-semibold text-red-600 flex items-center gap-1')}>
          {task.overdue && <AlertCircle className="h-3 w-3" />}
          {formatDate(task.dueDate)}
        </span>
        <span>
          {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} sub
        </span>
      </div>
    </div>
  );
};

const KanbanColumn: React.FC<{ col: { id: TaskStatus; label: string; dot: string }; tasks: TaskItem[] }> = ({
  col,
  tasks,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-w-[270px] flex-1 flex-col rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50',
        isOver && 'ring-2 ring-[#2563EB]/40'
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', col.dot)} />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{col.label}</span>
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800">
          {tasks.length}
        </span>
      </div>
      <SortableContext items={tasks.map((t) => `task-${t.id}`)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5 flex-1">
          {tasks.map((t) => (
            <KanbanCard key={t.id} task={t} />
          ))}
        </div>
      </SortableContext>
    </div>
  );
};

export const TasksWorkspacePage: React.FC = () => {
  const [params] = useSearchParams();
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [view, setView] = useState<'KANBAN' | 'LIST' | 'CALENDAR'>('KANBAN');
  const [projectId, setProjectId] = useState(params.get('projectId') || '');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newProjectId, setNewProjectId] = useState(params.get('projectId') || '');
  const [newPriority, setNewPriority] = useState('MEDIUM');
  const [newDue, setNewDue] = useState('');
  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [newEstHours, setNewEstHours] = useState('4');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const tasksQ = useQuery({
    queryKey: ['tasks-workspace', { projectId, priority, search }],
    queryFn: () =>
      tasksApi.list({
        projectId: projectId ? Number(projectId) : undefined,
        priority: priority || undefined,
        search: search || undefined,
        page: 0,
        size: 100,
      }),
  });

  const projectsQ = useQuery({
    queryKey: ['projects-dropdown'],
    queryFn: () => projectsApi.list({ page: 0, size: 50 }),
  });

  const usersQ = useQuery({
    queryKey: ['users-dropdown'],
    queryFn: () => usersApi.list({ page: 0, size: 100 }),
    enabled: hasRole('CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER'),
  });

  const moveMut = useMutation({
    mutationFn: ({ id, status, order }: { id: number; status: TaskStatus; order: number }) =>
      tasksApi.moveKanban(id, { status, kanbanOrder: order }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks-workspace'] }),
    onError: (err) => {
      showToast(extractErrorMessage(err, 'Permission denied or invalid transition'), 'error');
      qc.invalidateQueries({ queryKey: ['tasks-workspace'] });
    },
  });

  const createMut = useMutation({
    mutationFn: () =>
      tasksApi.create({
        projectId: Number(newProjectId),
        title: newTitle,
        description: newDesc,
        priority: newPriority,
        dueDate: newDue ? `${newDue}T17:00:00Z` : undefined,
        estimatedHours: Number(newEstHours || 4),
        assigneeIds: newAssigneeId ? [Number(newAssigneeId)] : [],
      }),
    onSuccess: () => {
      showToast('Task created', 'success');
      setCreateOpen(false);
      setNewTitle('');
      setNewDesc('');
      qc.invalidateQueries({ queryKey: ['tasks-workspace'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const tasks = tasksQ.data?.content || [];

  const tasksByColumn = useMemo(() => {
    const map: Record<TaskStatus, TaskItem[]> = {
      BACKLOG: [],
      TODO: [],
      IN_PROGRESS: [],
      IN_REVIEW: [],
      BLOCKED: [],
      COMPLETED: [],
    };
    tasks.forEach((t) => {
      if (map[t.status]) map[t.status].push(t);
    });
    return map;
  }, [tasks]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const taskId = Number(String(active.id).replace('task-', ''));
    const overId = String(over.id);

    let targetStatus: TaskStatus | undefined;
    if (COLUMNS.some((c) => c.id === overId)) {
      targetStatus = overId as TaskStatus;
    } else if (overId.startsWith('task-')) {
      const overTask = tasks.find((t) => `task-${t.id}` === overId);
      targetStatus = overTask?.status;
    }
    if (!targetStatus) return;

    const currentTask = tasks.find((t) => t.id === taskId);
    if (!currentTask || currentTask.status === targetStatus) return;
    moveMut.mutate({ id: taskId, status: targetStatus, order: tasksByColumn[targetStatus].length });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Smart Task Workspace</h1>
          <p className="text-xs text-slate-500">Kanban drag-and-drop board, structured list view, and deadline calendar</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            {[
              { id: 'KANBAN' as const, label: 'Kanban', icon: Kanban },
              { id: 'LIST' as const, label: 'List', icon: List },
              { id: 'CALENDAR' as const, label: 'Deadlines', icon: CalIcon },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setView(tab.id)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium',
                    view === tab.id ? 'bg-[#172554] text-white' : 'text-slate-600 dark:text-slate-300'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" /> {tab.label}
                </button>
              );
            })}
          </div>

          {hasRole('CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER') && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Task
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-3 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter tasks..."
          className="h-9 flex-1 min-w-[180px] rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900"
        />
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Projects</option>
          {(projectsQ.data?.content || []).map((p) => (
            <option key={p.id} value={p.id}>{p.projectKey} — {p.name}</option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Priorities</option>
          {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </Card>

      {tasksQ.isLoading && <LoadingSkeleton rows={4} />}
      {tasksQ.isError && <ErrorState message={extractErrorMessage(tasksQ.error)} onRetry={tasksQ.refetch} />}

      {!tasksQ.isLoading && !tasksQ.isError && view === 'KANBAN' && (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-3 overflow-x-auto pb-4">
            {COLUMNS.map((col) => (
              <KanbanColumn key={col.id} col={col} tasks={tasksByColumn[col.id]} />
            ))}
          </div>
        </DndContext>
      )}

      {!tasksQ.isLoading && !tasksQ.isError && view === 'LIST' && (
        tasks.length === 0 ? (
          <EmptyState title="No tasks found" description="Adjust filters or create a task for your team." />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-3 font-medium">Task</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Assignee</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Deadline</th>
                  <th className="px-4 py-3 font-medium">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {tasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium">
                      <Link to={`/tasks/${t.id}`} className="hover:text-[#2563EB]">
                        <span className="font-mono text-slate-400 mr-2">{t.taskKey}</span>
                        {t.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{t.projectName}</td>
                    <td className="px-4 py-3">{t.assignees[0]?.fullName || 'Unassigned'}</td>
                    <td className="px-4 py-3"><PriorityBadge value={t.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge value={t.status} /></td>
                    <td className={cn('px-4 py-3', t.overdue && 'text-red-600 font-semibold')}>
                      {formatDate(t.dueDate)}
                    </td>
                    <td className="px-4 py-3">{t.progressPercentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      )}

      {!tasksQ.isLoading && !tasksQ.isError && view === 'CALENDAR' && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Upcoming Task Deadlines</h3>
            <Link to="/calendar" className="text-xs font-medium text-[#2563EB] hover:underline">
              Open Full Calendar (Month / Week / Day) →
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...tasks]
              .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
              .map((t) => (
                <Link key={t.id} to={`/tasks/${t.id}`} className="flex items-center justify-between py-2.5 text-xs hover:bg-slate-50 px-2 rounded-lg dark:hover:bg-slate-800/40">
                  <div>
                    <span className="font-mono text-slate-400 mr-2">{t.taskKey}</span>
                    <span className="font-medium">{t.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(t.overdue && 'text-red-600 font-semibold')}>{formatDate(t.dueDate)}</span>
                    <StatusBadge value={t.status} />
                  </div>
                </Link>
              ))}
          </div>
        </Card>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Task" size="lg">
        <div className="space-y-4">
          <Select label="Project" value={newProjectId} onChange={(e) => setNewProjectId(e.target.value)}>
            <option value="">Select Project</option>
            {(projectsQ.data?.content || []).map((p) => (
              <option key={p.id} value={p.id}>{p.projectKey} — {p.name}</option>
            ))}
          </Select>
          <Input label="Task Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Implement JWT Refresh Rotation" />
          <Textarea label="Description" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Priority" value={newPriority} onChange={(e) => setNewPriority(e.target.value)}>
              {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
            <Select label="Assign To" value={newAssigneeId} onChange={(e) => setNewAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {(usersQ.data?.content || []).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Due Date" type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} />
            <Input label="Estimated Hours" type="number" step="0.5" value={newEstHours} onChange={(e) => setNewEstHours(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => newProjectId && newTitle.trim() && createMut.mutate()} isLoading={createMut.isPending}>
              Create Task
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
