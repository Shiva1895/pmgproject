import React from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

export const LoadingPreloader: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center"
  >
    <Loader2 className="h-9 w-9 animate-spin text-blue-600" aria-hidden="true" />
    <div>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">SmartTask</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Loading your workspace...</p>
    </div>
    <span className="sr-only">Loading your workspace</span>
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div role="status" aria-label="Loading data" className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="h-14 rounded-xl bg-slate-200/70 dark:bg-slate-800/70"
      />
    ))}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}> = ({ title, description, actionLabel, onAction, icon }) => (
  <Card className="flex flex-col items-center justify-center py-12 px-6 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      {icon || <Inbox className="h-6 w-6" />}
    </div>
    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h4>
    <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>
    {actionLabel && onAction && (
      <Button className="mt-4" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </Card>
);

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <Card className="flex flex-col items-center justify-center border-red-200 py-10 px-6 text-center dark:border-red-900/50">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
      <AlertTriangle className="h-5 w-5" />
    </div>
    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Unable to load data</h4>
    <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        <RefreshCw className="h-3.5 w-3.5" /> Try again
      </Button>
    )}
  </Card>
);
