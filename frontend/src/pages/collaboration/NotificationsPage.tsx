import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationsApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { cn, formatDateTime } from '@/utils/cn';

export const NotificationsPage: React.FC = () => {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['notifications-list'], queryFn: notificationsApi.list });

  const markAllMut = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications-list'] });
      qc.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  if (query.isLoading) return <LoadingSkeleton rows={4} />;
  if (query.isError) return <ErrorState message={extractErrorMessage(query.error)} onRetry={query.refetch} />;

  const items = query.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">Notification Center</h1>
          <p className="text-xs text-slate-500">Real-time task assignments, deadline reminders, mentions, and approvals</p>
        </div>
        {items.some((n) => !n.read) && (
          <Button variant="outline" size="sm" onClick={() => markAllMut.mutate()}>
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState title="No notifications" description="Real-time alerts will appear here as your team collaborates." icon={<Bell className="h-6 w-6" />} />
      ) : (
        <Card>
          <CardContent className="pt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((n) => (
              <div
                key={n.id}
                onClick={async () => {
                  if (!n.read) {
                    await notificationsApi.markRead(n.id);
                    qc.invalidateQueries({ queryKey: ['notifications-list'] });
                    qc.invalidateQueries({ queryKey: ['notifications-unread'] });
                  }
                }}
                className={cn(
                  'flex items-start justify-between gap-4 py-3.5 px-2 cursor-pointer rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40',
                  !n.read && 'bg-blue-50/40 dark:bg-blue-950/20'
                )}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={n.read ? 'neutral' : 'blue'}>{n.category.replace('_', ' ')}</Badge>
                    <p className="text-sm font-medium">{n.title}</p>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap">{formatDateTime(n.createdAt)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
