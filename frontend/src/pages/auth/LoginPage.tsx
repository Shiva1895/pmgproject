import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Layers, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

const loginSchema = z.object({
  emailOrUsername: z.string().min(2, 'Enter your email or username'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;
type PortalMode = 'EMPLOYEE' | 'ADMIN' | 'CLIENT';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [portal, setPortal] = useState<PortalMode>('EMPLOYEE');
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const user = await login(values.emailOrUsername, values.password);
      showToast(`Welcome back, ${user.firstName}!`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Invalid credentials or account inactive'));
    }
  };

  const quickFillDemo = (email: string) => {
    setValue('emailOrUsername', email);
    setValue('password', 'SmartTask@2026');
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#172554] text-white">
            <Layers className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#172554] dark:text-white">Sign in to SmartTask</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Select your portal experience and enter your credentials
          </p>
        </div>

        {/* Separate Authentication Experience Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827]">
          {[
            { id: 'EMPLOYEE' as PortalMode, label: 'Team / Staff', icon: UserCheck },
            { id: 'ADMIN' as PortalMode, label: 'Executive / CEO', icon: Shield },
            { id: 'CLIENT' as PortalMode, label: 'Client Portal', icon: Building2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPortal(tab.id)}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors',
                  portal === tab.id
                    ? 'bg-[#172554] text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {serverError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
                  {serverError}
                </div>
              )}

              <Input
                label="Work Email or Username"
                placeholder={
                  portal === 'ADMIN'
                    ? 'ceo@smarttask.dev'
                    : portal === 'CLIENT'
                      ? 'client@acmecorp.com'
                      : 'pm@smarttask.dev'
                }
                error={errors.emailOrUsername?.message}
                {...register('emailOrUsername')}
              />

              <Input
                label="Password"
                type="password"
                placeholder="••••••••••••"
                error={errors.password?.message}
                {...register('password')}
              />

              <div className="flex items-center justify-between text-xs">
                <Link to="/forgot-password" className="font-medium text-[#2563EB] hover:underline">
                  Forgot password?
                </Link>
                <Link to="/register" className="text-slate-500 hover:text-slate-900 dark:hover:text-white">
                  Create account
                </Link>
              </div>

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Sign In to {portal === 'ADMIN' ? 'Executive Console' : portal === 'CLIENT' ? 'Client Portal' : 'Workspace'}
              </Button>
            </form>

            {/* Seeded Demo Quick-Fill for Local Evaluation */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-[11px] font-medium text-slate-500 mb-2">
                Seeded Demo Accounts (password: <code className="font-mono">SmartTask@2026</code>):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'CEO', email: 'ceo@smarttask.dev' },
                  { label: 'PM', email: 'pm@smarttask.dev' },
                  { label: 'TA', email: 'ta@smarttask.dev' },
                  { label: 'Team Lead', email: 'lead@smarttask.dev' },
                  { label: 'Developer', email: 'dev@smarttask.dev' },
                  { label: 'Client', email: 'client@smarttask.dev' },
                ].map((acc) => (
                  <button
                    key={acc.label}
                    type="button"
                    onClick={() => quickFillDemo(acc.email)}
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
