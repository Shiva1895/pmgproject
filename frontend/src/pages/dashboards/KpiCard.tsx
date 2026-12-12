import React from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  icon: React.FC<{ className?: string }>;
  tone?: 'navy' | 'blue' | 'violet' | 'green' | 'amber' | 'red';
}> = ({ label, value, hint, icon: Icon, tone = 'blue' }) => {
  const toneStyles: Record<string, string> = {
    navy: 'bg-[#172554]/10 text-[#172554] dark:bg-blue-950 dark:text-blue-200',
    blue: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400',
    violet: 'bg-violet-50 text-[#7C3AED] dark:bg-violet-950/60 dark:text-violet-300',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400',
  };

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {value}
            </p>
            {hint && <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>}
          </div>
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', toneStyles[tone])}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
