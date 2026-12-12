import React from 'react';
import { cn, humanizeEnum } from '@/utils/cn';

type BadgeTone = 'neutral' | 'blue' | 'navy' | 'violet' | 'green' | 'amber' | 'red';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  blue: 'bg-blue-50 text-blue-700 border border-blue-200/70 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
  navy: 'bg-[#172554]/10 text-[#172554] dark:bg-blue-900/40 dark:text-blue-200',
  violet: 'bg-violet-50 text-violet-700 border border-violet-200/70 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
  green: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  amber: 'bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  red: 'bg-red-50 text-red-700 border border-red-200/70 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}> = ({ children, tone = 'neutral', className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
      TONE_CLASSES[tone],
      className
    )}
  >
    {children}
  </span>
);

export function priorityTone(priority?: string): BadgeTone {
  switch (priority) {
    case 'CRITICAL':
      return 'red';
    case 'HIGH':
      return 'amber';
    case 'MEDIUM':
      return 'blue';
    default:
      return 'neutral';
  }
}

export function statusTone(status?: string): BadgeTone {
  switch (status) {
    case 'COMPLETED':
    case 'APPROVED':
    case 'HEALTHY':
    case 'CONVERTED_TO_PROJECT':
      return 'green';
    case 'IN_PROGRESS':
    case 'IN_REVIEW':
    case 'UNDER_REVIEW':
      return 'blue';
    case 'BLOCKED':
    case 'REJECTED':
    case 'DELAYED':
    case 'CRITICAL':
    case 'CANCELLED':
      return 'red';
    case 'ON_HOLD':
    case 'AT_RISK':
    case 'UNDER_CEO_REVIEW':
    case 'DISCUSSION_IN_PROGRESS':
      return 'amber';
    default:
      return 'neutral';
  }
}

export const StatusBadge: React.FC<{ value?: string }> = ({ value }) => (
  <Badge tone={statusTone(value)}>{humanizeEnum(value)}</Badge>
);

export const PriorityBadge: React.FC<{ value?: string }> = ({ value }) => (
  <Badge tone={priorityTone(value)}>{humanizeEnum(value)}</Badge>
);
