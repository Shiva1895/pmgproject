import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';
import { collaborationApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { formatDateTime } from '@/utils/cn';

export const ActivityLogsPage: React.FC = () => {
  const query = useQuery({
    queryKey: ['activity-logs'],
    queryFn: () => collaborationApi.listActivityLogs({ page: 0, size: 50 }),
  });

  if (query.isLoading) return <LoadingSkeleton rows={5} />;
  if (query.isError) return <ErrorState message={extractErrorMessage(query.error)} onRetry={query.refetch} />;

  const logs = query.data?.content || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#172554] dark:text-white flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#2563EB]" /> Audit & Activity Timeline
        </h1>
        <p className="text-xs text-slate-500">Immutable record of project transitions, task approvals, and security events</p>
      </div>

      <Card>
        <CardContent className="pt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {logs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No activity logs recorded yet.</p>
          ) : (
            logs.map((l) => (
              <div key={String(l.id)} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <Badge tone="navy">{String(l.entityType)}</Badge>
                  <span className="font-semibold">{String(l.action)}</span>
                  <span className="text-slate-500">by {String(l.actorName || 'System')}</span>
                </div>
                <span className="text-slate-400">{formatDateTime(String(l.createdAt || ''))}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
};
