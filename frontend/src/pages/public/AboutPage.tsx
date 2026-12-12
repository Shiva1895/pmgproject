import React from 'react';
import { Shield, Database, Cpu, Workflow } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
    <div>
      <h1 className="text-3xl font-bold text-[#172554] dark:text-white">About SmartTask Enterprise</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        Designed for software organizations, engineering teams, startups, and technical development clubs,
        SmartTask combines structured hierarchical governance with fast daily task execution.
      </p>
    </div>

    <div className="grid gap-5 md:grid-cols-2">
      {[
        {
          icon: Shield,
          title: 'Zero-Trust Backend Authorization',
          body: 'JWT access tokens, rotating refresh tokens, BCrypt password hashing, and object-level permission checks validate every request on the Spring Boot backend.',
        },
        {
          icon: Database,
          title: 'PostgreSQL + Flyway Architecture',
          body: 'Normalized relational schema across users, departments, teams, client requests, projects, milestones, dependencies, time entries, and audit logs.',
        },
        {
          icon: Workflow,
          title: 'Multi-Stage Approval Engine',
          body: 'Structured review gates connect Team Members, Team Leaders, Technical Architects, Project Managers, Clients, and CEOs with full activity history.',
        },
        {
          icon: Cpu,
          title: 'Configurable AI + Safe Fallback',
          body: 'Integrates with OpenAI or Gemini via server-side environment variables and falls back gracefully to deterministic database heuristics when offline.',
        },
      ].map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title}>
            <CardContent className="pt-6">
              <Icon className="h-5 w-5 text-[#2563EB]" />
              <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{item.body}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  </div>
);
