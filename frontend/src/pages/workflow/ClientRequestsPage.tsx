import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Plus } from 'lucide-react';
import { clientsApi, usersApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDate } from '@/utils/cn';

export const ClientRequestsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [submitOpen, setSubmitOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [goals, setGoals] = useState('');
  const [priority, setPriority] = useState('HIGH');
  const [deadline, setDeadline] = useState('');

  const [convertId, setConvertId] = useState<number | null>(null);
  const [projectKey, setProjectKey] = useState('PRJ-101');
  const [pmId, setPmId] = useState('');
  const [taId, setTaId] = useState('');

  const reqQ = useQuery({ queryKey: ['client-requests'], queryFn: clientsApi.listRequests });
  const usersQ = useQuery({
    queryKey: ['users-leadership'],
    queryFn: () => usersApi.list({ page: 0, size: 100 }),
    enabled: hasRole('CEO'),
  });

  const submitMut = useMutation({
    mutationFn: () =>
      clientsApi.submitRequest({
        title,
        description,
        businessGoals: goals,
        priority,
        desiredDeadline: deadline || undefined,
      }),
    onSuccess: () => {
      showToast('Project request submitted for CEO review', 'success');
      setSubmitOpen(false);
      setTitle('');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['client-requests'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const reviewMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      clientsApi.reviewRequest(id, { status }),
    onSuccess: () => {
      showToast('Request status updated', 'success');
      qc.invalidateQueries({ queryKey: ['client-requests'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const convertMut = useMutation({
    mutationFn: () =>
      clientsApi.convertToProject(convertId!, {
        projectKey,
        projectManagerId: Number(pmId),
        technicalArchitectId: Number(taId),
      }),
    onSuccess: () => {
      showToast('Request converted to project & leadership assigned!', 'success');
      setConvertId(null);
      qc.invalidateQueries({ queryKey: ['client-requests'] });
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (reqQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (reqQ.isError) return <ErrorState message={extractErrorMessage(reqQ.error)} onRetry={reqQ.refetch} />;

  const requests = reqQ.data || [];
  const users = usersQ.data?.content || [];
  const pms = users.filter((u) => u.roles.includes('PROJECT_MANAGER'));
  const tas = users.filter((u) => u.roles.includes('TECHNICAL_ARCHITECT'));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Client Project Requests</h1>
          <p className="text-xs text-slate-500">Client intake, CEO review, discussion, and PM/TA project conversion</p>
        </div>
        {hasRole('CLIENT', 'CEO') && (
          <Button size="sm" onClick={() => setSubmitOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Submit Request
          </Button>
        )}
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No client requests yet"
          description="Clients can submit project proposals here for CEO review."
          icon={<Briefcase className="h-6 w-6" />}
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs text-[#2563EB]">{r.requestCode}</span>
                    <h3 className="text-base font-semibold">{r.title}</h3>
                    <p className="text-xs text-slate-500">
                      Client: {r.clientName} · Desired Deadline: {formatDate(r.desiredDeadline)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge value={r.priority} />
                    <StatusBadge value={r.status} />
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{r.description}</p>
                {hasRole('CEO') && r.status !== 'CONVERTED_TO_PROJECT' && r.status !== 'REJECTED' && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <Button size="sm" variant="outline" onClick={() => reviewMut.mutate({ id: r.id, status: 'DISCUSSION_IN_PROGRESS' })}>
                      Discuss with PM & TA
                    </Button>
                    <Button size="sm" variant="success" onClick={() => setConvertId(r.id)}>
                      Approve & Assign PM/TA
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => reviewMut.mutate({ id: r.id, status: 'REJECTED' })}>
                      Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit Project Request" size="lg">
        <div className="space-y-4">
          <Input label="Project Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enterprise Billing Portal" />
          <Textarea label="Scope & Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Textarea label="Business Objectives" value={goals} onChange={(e) => setGoals(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
              {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
            <Input label="Desired Deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSubmitOpen(false)}>Cancel</Button>
            <Button onClick={() => title && description && submitMut.mutate()} isLoading={submitMut.isPending}>Submit Request</Button>
          </div>
        </div>
      </Modal>

      <Modal open={convertId !== null} onClose={() => setConvertId(null)} title="Approve & Assign PM / TA" size="md">
        <div className="space-y-4">
          <Input label="Project Key" value={projectKey} onChange={(e) => setProjectKey(e.target.value)} />
          <Select label="Assign Project Manager" value={pmId} onChange={(e) => setPmId(e.target.value)}>
            <option value="">Select PM</option>
            {pms.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </Select>
          <Select label="Assign Technical Architect" value={taId} onChange={(e) => setTaId(e.target.value)}>
            <option value="">Select TA</option>
            {tas.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConvertId(null)}>Cancel</Button>
            <Button onClick={() => pmId && taId && convertMut.mutate()} isLoading={convertMut.isPending}>Convert to Project</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
