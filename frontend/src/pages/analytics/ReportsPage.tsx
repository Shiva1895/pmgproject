import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileBarChart2, FileSpreadsheet } from 'lucide-react';
import { projectsApi, reportsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const ReportsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const projectsQ = useQuery({
    queryKey: ['projects-reports'],
    queryFn: () => projectsApi.list({ page: 0, size: 50 }),
  });

  const downloadProjectPdf = async () => {
    if (!selectedProjectId) return;
    try {
      const res = await reportsApi.downloadProjectPdf(Number(selectedProjectId));
      triggerDownload(res.data, `project-${selectedProjectId}-report.pdf`);
      showToast('Project PDF downloaded', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const downloadTasksCsv = async () => {
    try {
      const res = await reportsApi.downloadTasksCsv();
      triggerDownload(res.data, 'smarttask-tasks-report.csv');
      showToast('Tasks CSV exported', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const downloadOrgPdf = async () => {
    try {
      const res = await reportsApi.downloadOrgMonthlyPdf();
      triggerDownload(res.data, 'organization-monthly-report.pdf');
      showToast('Organization report downloaded', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#172554] dark:text-white">Reports & Exports</h1>
        <p className="text-xs text-slate-500">Export live PDF & CSV reports generated securely on the backend</p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><FileBarChart2 className="h-4 w-4 text-[#2563EB]" /> Project PDF Report</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Select label="Select Project" value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)}>
              <option value="">Choose a project</option>
              {(projectsQ.data?.content || []).map((p) => (
                <option key={p.id} value={p.id}>{p.projectKey} — {p.name}</option>
              ))}
            </Select>
            <Button size="sm" className="w-full" disabled={!selectedProjectId} onClick={downloadProjectPdf}>
              <Download className="h-3.5 w-3.5" /> Export PDF
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Tasks CSV Export</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-slate-500">
              Download authorized task metrics, priorities, statuses, hours, and deadlines as CSV.
            </p>
            <Button size="sm" variant="outline" className="w-full" onClick={downloadTasksCsv}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </CardContent>
        </Card>

        {hasRole('CEO') && (
          <Card>
            <CardHeader><CardTitle>Executive Monthly PDF</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-slate-500">
                Organization-wide summary across departments, projects, delayed items, and completion velocity.
              </p>
              <Button size="sm" variant="navy" className="w-full" onClick={downloadOrgPdf}>
                <Download className="h-3.5 w-3.5" /> Download Executive PDF
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
