import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { projectsApi, usersApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';

const schema = z.object({
  projectKey: z.string().min(2, 'Project key is required').max(20),
  name: z.string().min(3, 'Project name is required'),
  description: z.string().min(10, 'Provide a concise project description'),
  objectives: z.string().optional(),
  projectCategory: z.string().optional(),
  technologyStack: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  status: z.enum(['PLANNING', 'NOT_STARTED', 'IN_PROGRESS', 'ON_HOLD', 'UNDER_REVIEW', 'COMPLETED', 'CANCELLED']),
  startDate: z.string().optional(),
  deadline: z.string().optional(),
  estimatedBudget: z.string().optional(),
  projectManagerId: z.string().optional(),
  technicalArchitectId: z.string().optional(),
  clientId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export const ProjectCreateEditPage: React.FC = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const existingQ = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsApi.get(Number(id)),
    enabled: isEdit,
  });

  const usersQ = useQuery({
    queryKey: ['users-all-select'],
    queryFn: () => usersApi.list({ page: 0, size: 100 }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'HIGH', status: 'PLANNING' },
  });

  useEffect(() => {
    if (existingQ.data) {
      const p = existingQ.data;
      reset({
        projectKey: p.projectKey,
        name: p.name,
        description: p.description,
        objectives: p.objectives || '',
        projectCategory: p.projectCategory || '',
        technologyStack: p.technologyStack || '',
        priority: p.priority,
        status: p.status,
        startDate: p.startDate ? p.startDate.slice(0, 10) : '',
        deadline: p.deadline ? p.deadline.slice(0, 10) : '',
        estimatedBudget: p.estimatedBudget ? String(p.estimatedBudget) : '',
        projectManagerId: p.projectManagerId ? String(p.projectManagerId) : '',
        technicalArchitectId: p.technicalArchitectId ? String(p.technicalArchitectId) : '',
        clientId: p.clientId ? String(p.clientId) : '',
      });
    }
  }, [existingQ.data, reset]);

  const users = usersQ.data?.content || [];
  const pms = users.filter((u) => u.roles.includes('PROJECT_MANAGER') || u.roles.includes('CEO'));
  const tas = users.filter((u) => u.roles.includes('TECHNICAL_ARCHITECT'));
  const clients = users.filter((u) => u.roles.includes('CLIENT'));

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        ...values,
        estimatedBudget: values.estimatedBudget ? Number(values.estimatedBudget) : null,
        projectManagerId: values.projectManagerId ? Number(values.projectManagerId) : null,
        technicalArchitectId: values.technicalArchitectId ? Number(values.technicalArchitectId) : null,
        clientId: values.clientId ? Number(values.clientId) : null,
      };
      const saved = isEdit
        ? await projectsApi.update(Number(id), payload)
        : await projectsApi.create(payload);
      showToast(isEdit ? 'Project updated' : 'Project created', 'success');
      qc.invalidateQueries({ queryKey: ['projects'] });
      navigate(`/projects/${saved.id}`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#172554] dark:text-white">
          {isEdit ? 'Edit Project Details' : 'Create Enterprise Project'}
        </h1>
        <p className="text-xs text-slate-500">Define scope, leadership, timeline, and technology stack</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input label="Project Key" placeholder="STPM-01" error={errors.projectKey?.message} {...register('projectKey')} disabled={isEdit} />
              <div className="sm:col-span-2">
                <Input label="Project Name" placeholder="Customer Analytics Platform" error={errors.name?.message} {...register('name')} />
              </div>
            </div>

            <Textarea label="Description" error={errors.description?.message} {...register('description')} />
            <Textarea label="Project Objectives" placeholder="Key deliverables and measurable outcomes..." {...register('objectives')} />

            <div className="grid gap-3 sm:grid-cols-3">
              <Select label="Priority" {...register('priority')}>
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
              <Select label="Status" {...register('status')}>
                {['PLANNING', 'NOT_STARTED', 'IN_PROGRESS', 'ON_HOLD', 'UNDER_REVIEW', 'COMPLETED', 'CANCELLED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
              <Input label="Category" placeholder="Web SaaS / FinTech" {...register('projectCategory')} />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Input label="Start Date" type="date" {...register('startDate')} />
              <Input label="Expected Deadline" type="date" {...register('deadline')} />
              <Input label="Estimated Budget (USD)" type="number" step="0.01" {...register('estimatedBudget')} />
            </div>

            <Input label="Technology Stack" placeholder="React, TypeScript, Spring Boot, PostgreSQL" {...register('technologyStack')} />

            <div className="grid gap-3 sm:grid-cols-3">
              <Select label="Project Manager" {...register('projectManagerId')}>
                <option value="">Select PM</option>
                {pms.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
              </Select>
              <Select label="Technical Architect" {...register('technicalArchitectId')}>
                <option value="">Select TA</option>
                {tas.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
              </Select>
              <Select label="Client" {...register('clientId')}>
                <option value="">Internal / Select Client</option>
                {clients.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
              <Button type="submit" isLoading={isSubmitting}>
                {isEdit ? 'Save Changes' : 'Create Project'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
