'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '@negu/validation';
import type { AuthUserDto } from '@negu/shared-types';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import type { z } from 'zod';

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterForm) => {
    setError('');
    try {
      const data = await apiRequest<{ user: AuthUserDto }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setUser(data.user);
      router.push('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
            N
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Create your free account</h1>
          <p className="tamil text-sm text-slate-500 dark:text-slate-400">
            உங்கள் ஆங்கிலக் கற்றல் பயணத்தை இன்றே தொடங்குங்கள்.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card-surface rounded-2xl p-6 shadow-sm space-y-4">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium mb-1.5">Full name</label>
            <input id="fullName" type="text" className="input-field" placeholder="e.g. Karthik Raja" {...register('fullName')} />
            {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1.5">Email address</label>
            <input id="email" type="email" autoComplete="email" className="input-field" placeholder="you@example.com" {...register('email')} />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1.5">Password</label>
            <input id="password" type="password" autoComplete="new-password" className="input-field" placeholder="At least 8 characters with a number" {...register('password')} />
            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
            {isSubmitting ? 'Creating account...' : 'Create Account & Personalize'}
          </button>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
