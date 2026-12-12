import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Users } from 'lucide-react';
import { departmentsApi, teamsApi, usersApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';

export const TeamsAndDepartmentsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [deptOpen, setDeptOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [teamDeptId, setTeamDeptId] = useState('');
  const [teamName, setTeamName] = useState('');
  const [teamLeaderId, setTeamLeaderId] = useState('');

  const deptsQ = useQuery({ queryKey: ['departments'], queryFn: departmentsApi.list });
  const teamsQ = useQuery({ queryKey: ['teams'], queryFn: () => teamsApi.list() });
  const usersQ = useQuery({
    queryKey: ['users-org'],
    queryFn: () => usersApi.list({ page: 0, size: 100 }),
    enabled: hasRole('CEO', 'PROJECT_MANAGER', 'TEAM_LEADER'),
  });

  const createDeptMut = useMutation({
    mutationFn: () => departmentsApi.create({ code: deptCode, name: deptName }),
    onSuccess: () => {
      showToast('Department created', 'success');
      setDeptOpen(false);
      setDeptCode('');
      setDeptName('');
      qc.invalidateQueries({ queryKey: ['departments'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const createTeamMut = useMutation({
    mutationFn: () =>
      teamsApi.create({
        departmentId: Number(teamDeptId),
        name: teamName,
        teamLeaderId: teamLeaderId ? Number(teamLeaderId) : undefined,
      }),
    onSuccess: () => {
      showToast('Team created', 'success');
      setTeamOpen(false);
      setTeamName('');
      qc.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (deptsQ.isLoading || teamsQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (deptsQ.isError) return <ErrorState message={extractErrorMessage(deptsQ.error)} onRetry={deptsQ.refetch} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Departments & Teams</h1>
          <p className="text-xs text-slate-500">Organizational units, team leaders, and member capacity workload</p>
        </div>
        <div className="flex gap-2">
          {hasRole('CEO') && (
            <Button variant="outline" size="sm" onClick={() => setDeptOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Department
            </Button>
          )}
          {hasRole('CEO', 'PROJECT_MANAGER') && (
            <Button size="sm" onClick={() => setTeamOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Team
            </Button>
          )}
        </div>
      </div>

      {/* Departments */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(deptsQ.data || []).map((d) => (
          <Card key={d.id}>
            <CardContent className="pt-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
                <Building2 className="h-4 w-4" />
                <span>{d.code}</span>
              </div>
              <h3 className="mt-2 text-sm font-semibold">{d.name}</h3>
              <p className="mt-1 text-xs text-slate-500">
                {d.teamCount} teams · {d.memberCount} members
              </p>
              {d.headUserName && (
                <p className="mt-1 text-[11px] text-slate-400">Head: {d.headUserName}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Teams */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-4 w-4 text-[#7C3AED]" /> Engineering & Delivery Teams</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {(teamsQ.data || []).map((t) => (
            <div key={t.id} className="rounded-xl border border-slate-200 p-4 space-y-3 dark:border-slate-800">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-semibold">{t.name}</h4>
                  <p className="text-xs text-slate-500">{t.departmentName} · Lead: {t.teamLeaderName || 'Unassigned'}</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300">
                  {t.memberCount} members
                </span>
              </div>
              {t.members.length > 0 && (
                <div className="space-y-2 pt-1">
                  {t.members.map((m) => {
                    const ratio = Math.min(100, Math.round((m.assignedHours / Math.max(1, m.weeklyCapacityHours)) * 100));
                    return (
                      <div key={m.id} className="text-xs">
                        <div className="flex justify-between">
                          <span>{m.fullName} ({m.memberRole})</span>
                          <span className="text-slate-500">{m.assignedHours}h / {m.weeklyCapacityHours}h</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                          <div className="h-1.5 rounded-full bg-[#7C3AED]" style={{ width: `${ratio}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Modal open={deptOpen} onClose={() => setDeptOpen(false)} title="Create Department" size="md">
        <div className="space-y-4">
          <Input label="Department Code" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="AI_RESEARCH" />
          <Input label="Department Name" value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="AI & Data Science" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeptOpen(false)}>Cancel</Button>
            <Button onClick={() => deptCode && deptName && createDeptMut.mutate()} isLoading={createDeptMut.isPending}>Create</Button>
          </div>
        </div>
      </Modal>

      <Modal open={teamOpen} onClose={() => setTeamOpen(false)} title="Create Team" size="md">
        <div className="space-y-4">
          <Select label="Department" value={teamDeptId} onChange={(e) => setTeamDeptId(e.target.value)}>
            <option value="">Select Department</option>
            {(deptsQ.data || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
          <Input label="Team Name" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Core Platform API Squad" />
          <Select label="Team Leader" value={teamLeaderId} onChange={(e) => setTeamLeaderId(e.target.value)}>
            <option value="">Assign later</option>
            {(usersQ.data?.content || []).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTeamOpen(false)}>Cancel</Button>
            <Button onClick={() => teamDeptId && teamName && createTeamMut.mutate()} isLoading={createTeamMut.isPending}>Create</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
