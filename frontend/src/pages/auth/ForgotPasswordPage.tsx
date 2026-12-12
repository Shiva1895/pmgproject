import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

const schema = z.object({ email: z.string().email('Enter a valid email address') });

export const ForgotPasswordPage: React.FC = () => {
  const [result, setResult] = useState<{ message: string; token?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: { email: string }) => {
    setError(null);
    try {
      const res = await authApi.forgotPassword(values.email);
      setResult({ message: res.message, token: res.resetTokenPreview });
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6 space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#172554] dark:text-white">Reset Your Password</h1>
            <p className="mt-1 text-xs text-slate-500">
              Enter your registered email to receive a password reset token.
            </p>
          </div>
          {error && <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>}
          {result && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 space-y-1.5">
              <p>{result.message}</p>
              {result.token && (
                <p>
                  Dev reset token: <code className="font-mono font-semibold">{result.token}</code>{' '}
                  <Link to={`/reset-password?token=${encodeURIComponent(result.token)}`} className="underline text-[#2563EB]">
                    Reset now
                  </Link>
                </p>
              )}
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label="Email Address" type="email" error={errors.email?.message} {...register('email')} />
            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Send Reset Instructions
            </Button>
          </form>
          <p className="text-center text-xs text-slate-500">
            <Link to="/login" className="text-[#2563EB] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
