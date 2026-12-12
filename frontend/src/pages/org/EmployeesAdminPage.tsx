import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, ShieldCheck } from 'lucide-react';
import { usersApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import type { RoleName } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { humanizeEnum } from '@/utils/cn';

const ALL_ROLES: RoleName[] = [
  'CEO',
  'PROJECT_MANAGER',
  'TECHNICAL_ARCHITECT',
  'TEAM_LEADER',
  'TEAM_MEMBER',
  'CLIENT',
];

export const EmployeesAdminPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('SmartTask@2026');
  const [designation, setDesignation] = useState('');
  const [role, setRole] = useState<RoleName>('TEAM_MEMBER');

  const usersQ = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () => usersApi.list({ search: search || undefined, page: 0, size: 50 }),
  });

  const createMut = useMutation({
    mutationFn: () =>
      usersApi.create({ firstName, lastName, email, username, password, designation, roles: [role] }),
    onSuccess: () => {
      showToast('User account created', 'success');
      setCreateOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, active, suspended }: { id: number; active?: boolean; suspended?: boolean }) =>
      usersApi.updateStatus(id, { active, suspended }),
    onSuccess: () => {
      showToast('Account status updated', 'success');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const roleMut = useMutation({
    mutationFn: ({ id, nextRole }: { id: number; nextRole: RoleName }) =>
      usersApi.assignRoles(id, [nextRole]),
    onSuccess: () => {
      showToast('Role updated', 'success');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (usersQ.isLoading) return <LoadingSkeleton rows={5} />;
  if (usersQ.isError) return <ErrorState message={extractErrorMessage(usersQ.error)} onRetry={usersQ.refetch} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#2563EB]" /> Employees, Roles & Access
          </h1>
          <p className="text-xs text-slate-500">Manage organization accounts, role assignments, activation, and suspension</p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Add Employee
        </Button>
      </div>

      <Card className="p-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employees by name, email, or designation..."
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900"
        />
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            <tr>
              <th className="px-4 py-3 font-medium">Employee</th>
              <th className="px-4 py-3 font-medium">Designation</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {(usersQ.data?.content || []).map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-white">{u.fullName}</p>
                  <p className="text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3">{u.designation || '—'}</td>
                <td className="px-4 py-3">
                  <select
                    value={u.roles[0] || 'TEAM_MEMBER'}
                    onChange={(e) => roleMut.mutate({ id: u.id, nextRole: e.target.value as RoleName })}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>{humanizeEnum(r)}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  {u.suspended ? (
                    <Badge tone="red">Suspended</Badge>
                  ) : u.active ? (
                    <Badge tone="green">Active</Badge>
                  ) : (
                    <Badge tone="neutral">Inactive</Badge>
                  )}
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <button
                    onClick={() => statusMut.mutate({ id: u.id, active: !u.active })}
                    className="text-[#2563EB] hover:underline"
                  >
                    {u.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => statusMut.mutate({ id: u.id, suspended: !u.suspended })}
                    className="text-amber-600 hover:underline"
                  >
                    {u.suspended ? 'Unsuspend' : 'Suspend'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Employee Account" size="lg">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            <Input label="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Designation" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Senior Backend Engineer" />
            <Select label="Role" value={role} onChange={(e) => setRole(e.target.value as RoleName)}>
              {ALL_ROLES.map((r) => <option key={r} value={r}>{humanizeEnum(r)}</option>)}
            </Select>
          </div>
          <Input label="Initial Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => createMut.mutate()} isLoading={createMut.isPending}>Create Account</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
