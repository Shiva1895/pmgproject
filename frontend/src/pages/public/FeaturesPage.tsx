import React from 'react';
import {
  Bell,
  Calendar,
  CheckSquare,
  Clock,
  FileText,
  FolderKanban,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';

const MODULES = [
  { icon: Users, title: 'Organization & 7 Core Departments', desc: 'Frontend, Backend, Database, UI/UX, QA, DevOps, and Project Management plus custom departments and team workload tracking.' },
  { icon: FolderKanban, title: 'Projects, Milestones & Approvals', desc: 'Track budgets, tech stacks, milestones, deliverables, and multi-stage PM/TA/CEO approvals.' },
  { icon: CheckSquare, title: 'Kanban, List & Calendar Tasks', desc: 'Drag-and-drop status transitions, subtasks, cycle-free dependencies, and automatic overdue detection.' },
  { icon: Clock, title: 'Time Tracking & Workload', desc: 'Built-in timer and manual time logs protected per employee to compare estimated vs actual effort.' },
  { icon: Bell, title: 'Real-Time WebSocket Alerts', desc: 'Instant STOMP notifications for assignments, mentions, deadlines, approvals, and announcements.' },
  { icon: Sparkles, title: '8-Feature AI Smart Assistant', desc: 'Project planning, task breakdown, descriptions, deadline suggestions, risk alerts, and weekly summaries.' },
  { icon: FileText, title: 'Live Analytics & PDF/CSV Reports', desc: 'Role-specific Recharts dashboards and instant server-generated PDF and CSV exports.' },
  { icon: Search, title: 'Global Command Search (Ctrl+K)', desc: 'Search across projects, tasks, people, teams, and milestones within your authorized scope.' },
  { icon: Calendar, title: 'Unified Calendar & Meetings', desc: 'Monthly, weekly, and daily views combining task deadlines, milestones, and scheduled team meetings.' },
];

export const FeaturesPage: React.FC = () => (
  <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold text-[#172554] dark:text-white">Platform Capabilities</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Every module is built with end-to-end backend validation, real database persistence, and role-aware UX.
      </p>
    </div>
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {MODULES.map((m) => {
        const Icon = m.icon;
        return (
          <Card key={m.title}>
            <CardContent className="pt-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-slate-900 dark:text-white">{m.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{m.desc}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  </div>
);
