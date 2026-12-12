import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Upload } from 'lucide-react';
import { collaborationApi, projectsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDateTime } from '@/utils/cn';

export const CollaborationPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [docProjectId, setDocProjectId] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('ARCHITECTURE');
  const [docFile, setDocFile] = useState<File | null>(null);

  const annQ = useQuery({ queryKey: ['announcements'], queryFn: collaborationApi.listAnnouncements });
  const projectsQ = useQuery({ queryKey: ['projects-collab'], queryFn: () => projectsApi.list({ page: 0, size: 50 }) });

  const createAnnMut = useMutation({
    mutationFn: () => collaborationApi.createAnnouncement({ title: annTitle, content: annContent, scope: 'ORGANIZATION' }),
    onSuccess: () => {
      showToast('Announcement published', 'success');
      setAnnTitle('');
      setAnnContent('');
      qc.invalidateQueries({ queryKey: ['announcements'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const uploadDocMut = useMutation({
    mutationFn: () =>
      collaborationApi.uploadProjectDocument(Number(docProjectId), {
        file: docFile!,
        title: docTitle,
        docType,
        clientVisible: docType === 'DELIVERABLE',
      }),
    onSuccess: () => {
      showToast('Project document uploaded', 'success');
      setDocTitle('');
      setDocFile(null);
      qc.invalidateQueries({ queryKey: ['project-docs'] });
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (annQ.isLoading) return <LoadingSkeleton rows={4} />;
  if (annQ.isError) return <ErrorState message={extractErrorMessage(annQ.error)} onRetry={annQ.refetch} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#172554] dark:text-white">Collaboration Workspace</h1>
        <p className="text-xs text-slate-500">Team announcements, architecture document sharing, and cross-team updates</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="h-4 w-4 text-[#2563EB]" /> Announcements</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {hasRole('CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER') && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <Input label="Announcement Title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
                <Textarea label="Message" value={annContent} onChange={(e) => setAnnContent(e.target.value)} />
                <Button size="sm" onClick={() => annTitle && annContent && createAnnMut.mutate()} isLoading={createAnnMut.isPending}>
                  Publish Announcement
                </Button>
              </div>
            )}
            <div className="space-y-3">
              {(annQ.data || []).map((a) => (
                <div key={String(a.id)} className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
                  <p className="text-sm font-semibold">{String(a.title)}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{String(a.content)}</p>
                  <p className="text-[11px] text-slate-400 mt-2">
                    {String(a.authorName || 'Lead')} · {formatDateTime(String(a.createdAt || ''))}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Upload className="h-4 w-4 text-[#7C3AED]" /> Upload Project / Architecture Document</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Select label="Project" value={docProjectId} onChange={(e) => setDocProjectId(e.target.value)}>
              <option value="">Select Project</option>
              {(projectsQ.data?.content || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Input label="Document Title" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="System Architecture v2" />
            <Select label="Document Type" value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="ARCHITECTURE">Architecture Document / Diagram</option>
              <option value="REQUIREMENT">Technical Requirement</option>
              <option value="DELIVERABLE">Client Deliverable</option>
              <option value="GENERAL">General Document</option>
            </Select>
            <input type="file" onChange={(e) => setDocFile(e.target.files?.[0] || null)} className="text-xs w-full" />
            <Button
              size="sm"
              disabled={!docProjectId || !docTitle || !docFile}
              onClick={() => uploadDocMut.mutate()}
              isLoading={uploadDocMut.isPending}
            >
              Upload Document
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
