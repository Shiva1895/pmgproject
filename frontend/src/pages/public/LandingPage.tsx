import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: '6-Role Enterprise RBAC',
    description:
      'Dedicated workspaces and backend-enforced permissions for CEO, PM, Technical Architect, Team Leader, Developer, and Client.',
  },
  {
    icon: FolderKanban,
    title: 'Kanban, List & Calendar Views',
    description:
      'Drag-and-drop task boards with dependency cycle checks, overdue detection, subtasks, and time logging.',
  },
  {
    icon: Sparkles,
    title: 'Grounded AI Smart Assistant',
    description:
      'Project breakdown, risk detection, workload insights, and priority guidance backed by real PostgreSQL metrics and safe fallback heuristics.',
  },
  {
    icon: BarChart3,
    title: 'Live Analytics & PDF/CSV Reports',
    description:
      'Real-time project health, team velocity, and exportable executive reports generated straight from your database.',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white py-20 sm:py-28 dark:border-slate-800 dark:bg-[#0B1120]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-[#7C3AED] dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" /> Enterprise Project & AI Task Orchestration
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-[#172554] sm:text-5xl lg:text-6xl dark:text-white">
              Align Teams, Ship Faster, Govern Every Milestone.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300">
              A centralized workspace uniting Client Requests, Executive Approvals, Technical Architecture,
              Sprint Kanban Execution, Real-Time WebSockets, and AI-Driven Risk Insights.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/login">
                <Button size="lg">
                  Open Workspace <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outline" size="lg">
                  Register Account
                </Button>
              </Link>
              <Link to="/features">
                <Button variant="ghost" size="lg">
                  Explore Capabilities
                </Button>
              </Link>
            </div>
          </div>

          {/* Workflow Strip */}
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="p-5 hover:border-blue-300 transition-colors dark:hover:border-blue-700">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#172554] text-white dark:bg-[#2563EB]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lifecycle Strip */}
      <section className="py-16 bg-[#F8FAFC] dark:bg-[#111827]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-[#172554] dark:text-white">
              Built Around Real Organizational Governance
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Every project flows through auditable stages from initial client request to final CEO sign-off.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                step: '01 · Intake & Leadership',
                desc: 'Clients submit requests; CEO reviews, approves, and assigns Project Managers & Technical Architects.',
                icon: Layers,
              },
              {
                step: '02 · Architecture & Execution',
                desc: 'TAs publish architecture docs, PMs define milestones & tasks, Team Leaders balance team workloads.',
                icon: Users,
              },
              {
                step: '03 · Review & Completion',
                desc: 'Developers log progress & hours, Team Leads & PM/TA review deliverables, CEO approves completion.',
                icon: CheckCircle2,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.step}>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
                      <Icon className="h-4 w-4" />
                      {card.step}
                    </div>
                    <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-300">{card.desc}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
