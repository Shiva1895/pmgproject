import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';

const registerSchema = z
  .object({
    firstName: z.string().min(2, 'First name is required'),
    lastName: z.string().min(2, 'Last name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    email: z.string().email('Valid email is required'),
    accountType: z.enum(['CLIENT', 'EMPLOYEE']),
    designation: z.string().optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { accountType: 'CLIENT' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    try {
      await registerUser({
        firstName: values.firstName,
        lastName: values.lastName,
        username: values.username,
        email: values.email,
        password: values.password,
        accountType: values.accountType,
        designation: values.designation,
      });
      showToast('Account created successfully!', 'success');
      navigate('/dashboard');
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#172554] dark:text-white">Create Your Account</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Register as a Client to submit project requests or as an Employee to join teams
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {serverError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
                  {serverError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="First Name" error={errors.firstName?.message} {...register('firstName')} />
                <Input label="Last Name" error={errors.lastName?.message} {...register('lastName')} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Username" error={errors.username?.message} {...register('username')} />
                <Input label="Work Email" type="email" error={errors.email?.message} {...register('email')} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Account Type" error={errors.accountType?.message} {...register('accountType')}>
                  <option value="CLIENT">Client (Project Requests & Tracking)</option>
                  <option value="EMPLOYEE">Employee (Team Member)</option>
                </Select>
                <Input label="Designation (Optional)" placeholder="e.g. Full-Stack Developer" {...register('designation')} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Password" type="password" error={errors.password?.message} {...register('password')} />
                <Input
                  label="Confirm Password"
                  type="password"
                  error={errors.confirmPassword?.message}
                  {...register('confirmPassword')}
                />
              </div>

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Create Account
              </Button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-[#2563EB] hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
