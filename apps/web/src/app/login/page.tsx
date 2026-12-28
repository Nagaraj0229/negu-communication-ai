'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@negu/validation';
import type { AuthUserDto } from '@negu/shared-types';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import type { z } from 'zod';

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    setError('');
    try {
      const data = await apiRequest<{ user: AuthUserDto }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setUser(data.user);
      router.push(data.user.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
            N
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back to Negu English</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Continue your daily English learning journey.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card-surface rounded-2xl p-6 shadow-sm space-y-4">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1.5">Email address</label>
            <input id="email" type="email" autoComplete="email" className="input-field" placeholder="you@example.com" {...register('email')} />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1.5">Password</label>
            <input id="password" type="password" autoComplete="current-password" className="input-field" placeholder="••••••••" {...register('password')} />
            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            New to Negu English?{' '}
            <Link href="/register" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Create free account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
