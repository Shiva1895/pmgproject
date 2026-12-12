import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { aiApi, projectsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';

export const AiAssistantPage: React.FC = () => {
  const { showToast } = useToast();
  const [idea, setIdea] = useState('');
  const [projectId, setProjectId] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [output, setOutput] = useState<{ title: string; payload: unknown } | null>(null);

  const statusQ = useQuery({ queryKey: ['ai-status'], queryFn: aiApi.status });
  const projectsQ = useQuery({ queryKey: ['projects-ai'], queryFn: () => projectsApi.list({ page: 0, size: 50 }) });

  const planMut = useMutation({
    mutationFn: () => aiApi.projectPlan({ idea }),
    onSuccess: (res) => setOutput({ title: 'AI Project Plan & Task Breakdown', payload: res }),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const descMut = useMutation({
    mutationFn: () => aiApi.taskDescription({ title: taskTitle }),
    onSuccess: (res) => setOutput({ title: 'AI Task Description', payload: res }),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const risksMut = useMutation({
    mutationFn: () => aiApi.risks(projectId ? Number(projectId) : undefined),
    onSuccess: (res) => setOutput({ title: 'Project Risk & Delay Analysis', payload: res }),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const prodMut = useMutation({
    mutationFn: () => aiApi.productivityInsights(),
    onSuccess: (res) => setOutput({ title: 'Database-Grounded Productivity Insights', payload: res }),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const priorityMut = useMutation({
    mutationFn: () => aiApi.priorityRecommendations(),
    onSuccess: (res) => setOutput({ title: 'Priority Recommendations', payload: res }),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const summaryMut = useMutation({
    mutationFn: () => aiApi.projectSummary({ projectId: Number(projectId), period: 'WEEKLY' }),
    onSuccess: (res) => setOutput({ title: 'Weekly Project Summary', payload: res }),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const aiStatus = statusQ.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#7C3AED]" /> AI Smart Assistant
          </h1>
          <p className="text-xs text-slate-500">
            Grounded in live PostgreSQL records — all suggestions require human review before saving
          </p>
        </div>
        {aiStatus && (
          <Badge tone={aiStatus.configured ? 'violet' : 'amber'}>
            {aiStatus.configured ? `Live AI (${aiStatus.provider})` : 'Setup Mode · Heuristic Fallback Active'}
          </Badge>
        )}
      </div>

      {aiStatus && !aiStatus.configured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">External AI API key not configured</p>
            <p className="mt-0.5">{aiStatus.message}</p>
          </div>
        </div>
      )}

      {aiStatus?.configured && (
        <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs text-violet-900 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-200">
          <CheckCircle2 className="h-4 w-4 text-[#7C3AED]" />
          Connected to {aiStatus.provider} ({aiStatus.model}). API keys remain securely on the backend.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>AI Project Planner & Task Breakdown</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              label="Describe a project idea or large requirement"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Build a multi-tenant client billing and invoice analytics module..."
            />
            <Button
              variant="violet"
              size="sm"
              disabled={!idea.trim()}
              onClick={() => planMut.mutate()}
              isLoading={planMut.isPending}
            >
              <Sparkles className="h-3.5 w-3.5" /> Generate Milestones & Tasks
            </Button>

            <div className="border-t border-slate-100 pt-4 space-y-2.5 dark:border-slate-800">
              <Input
                label="Quick Task Description Generator"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Implement WebSocket notification retry queue"
              />
              <Button
                variant="outline"
                size="sm"
                disabled={!taskTitle.trim()}
                onClick={() => descMut.mutate()}
                isLoading={descMut.isPending}
              >
                Draft Description
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Live Database Insights & Risk Analysis</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Select label="Scope to Project (Optional)" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">All Accessible Projects</option>
              {(projectsQ.data?.content || []).map((p) => (
                <option key={p.id} value={p.id}>{p.projectKey} — {p.name}</option>
              ))}
            </Select>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Button variant="outline" size="sm" onClick={() => risksMut.mutate()} isLoading={risksMut.isPending}>
                Detect Risks & Overdue Work
              </Button>
              <Button variant="outline" size="sm" onClick={() => prodMut.mutate()} isLoading={prodMut.isPending}>
                Productivity & Workload Insights
              </Button>
              <Button variant="outline" size="sm" onClick={() => priorityMut.mutate()} isLoading={priorityMut.isPending}>
                Priority Recommendations
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!projectId}
                onClick={() => summaryMut.mutate()}
                isLoading={summaryMut.isPending}
              >
                Generate Weekly Project Summary
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {output && (
        <Card className="border-violet-200 dark:border-violet-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#7C3AED]" />
              {output.title}
            </CardTitle>
            <Badge tone="violet">AI / Heuristic Output</Badge>
          </CardHeader>
          <CardContent>
            <pre className="max-h-96 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
              {JSON.stringify(output.payload, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
