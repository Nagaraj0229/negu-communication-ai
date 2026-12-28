'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Flame,
  RefreshCw,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardSummaryDto } from '@negu/shared-types';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiRequest<DashboardSummaryDto>('/dashboard'),
  });

  return (
    <AppShell>
      {isLoading && (
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          Failed to load dashboard. Please refresh or check API status.
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Greeting Banner */}
          <div className="flex flex-col gap-4 rounded-2xl bg-indigo-600 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                {data.currentLevel.replace('_', ' ')} Path
              </div>
              <h1 className="text-2xl font-bold tracking-tight">
                Welcome back, {data.user.fullName?.split(' ')[0] || 'Learner'}!
              </h1>
              <p className="text-sm text-indigo-100">
                {data.recommendedNextAction.description}
              </p>
            </div>
            <Link
              href={data.recommendedNextAction.route}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              {data.recommendedNextAction.title}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* KPI Cards — All real DB metrics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={<Flame className="h-5 w-5 text-amber-500" />}
              label="Current Streak"
              value={`${data.streak.current} day${data.streak.current === 1 ? '' : 's'}`}
              sub={`Best: ${data.streak.longest} days`}
            />
            <StatCard
              icon={<Zap className="h-5 w-5 text-indigo-500" />}
              label="Total XP"
              value={String(data.xp.total)}
              sub={`+${data.xp.today} XP today`}
            />
            <StatCard
              icon={<BookOpen className="h-5 w-5 text-emerald-500" />}
              label="Words Learned"
              value={`${data.vocabulary.introduced} / ${data.vocabulary.totalApproved}`}
              sub={`${data.vocabulary.mastered} mastered`}
            />
            <StatCard
              icon={<RefreshCw className="h-5 w-5 text-rose-500" />}
              label="Due for Revision"
              value={String(data.vocabulary.dueForRevision)}
              sub={`Target: ${data.vocabulary.dailyTarget} new/day`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Today's Plan */}
            <section className="card-surface rounded-2xl p-5 lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold">Today&apos;s Learning Plan</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {data.dailyPlan?.totalMinutes ?? 45} min personalized session
                  </p>
                </div>
                <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {data.dailyPlan?.completedTasks ?? 0}/{data.dailyPlan?.totalTasks ?? 0} done
                </span>
              </div>

              <div className="space-y-2.5">
                {data.dailyPlan?.tasks.map((task) => (
                  <Link
                    key={task.id}
                    href={task.targetRoute}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3 transition hover:border-indigo-300 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300 dark:text-slate-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium leading-snug">{task.title}</div>
                      {task.titleTamil && (
                        <div className="tamil text-xs text-slate-500 dark:text-slate-400">{task.titleTamil}</div>
                      )}
                    </div>
                    <span className="shrink-0 text-xs font-medium text-slate-400">
                      {task.estimatedMinutes}m
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Charts */}
            <div className="space-y-6 lg:col-span-7">
              <section className="card-surface rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold">Weekly XP Activity</h2>
                    <p className="text-xs text-slate-500">
                      {data.xp.weeklyEarned} / {data.xp.weeklyGoal} weekly XP goal
                    </p>
                  </div>
                  <Target className="h-4 w-4 text-indigo-500" />
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.weeklyActivity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={30} />
                      <Tooltip />
                      <Bar dataKey="xp" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="card-surface rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold">Vocabulary Growth</h2>
                    <p className="text-xs text-slate-500">Cumulative introduced &amp; mastered words</p>
                  </div>
                  <Trophy className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.vocabularyGrowth}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={30} />
                      <Tooltip />
                      <Area type="monotone" dataKey="cumulativeWords" stroke="#4f46e5" fill="#e0e7ff" name="Learned" />
                      <Area type="monotone" dataKey="masteredWords" stroke="#10b981" fill="#d1fae5" name="Mastered" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          </div>

          {/* Weak Topics & Recent Lessons */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="card-surface rounded-2xl p-5 space-y-3">
              <h2 className="font-bold">Focus Areas (Weak Topics)</h2>
              {data.weakTopics.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Complete a quiz to detect weak grammar or vocabulary areas automatically.
                </p>
              ) : (
                <div className="space-y-2">
                  {data.weakTopics.map((wt) => (
                    <Link key={wt.topic} href={wt.recommendedRoute} className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <span className="font-medium capitalize">{wt.topicTamil}</span>
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                        {wt.accuracy}% accuracy
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="card-surface rounded-2xl p-5 space-y-3">
              <h2 className="font-bold">Recent Completed Lessons</h2>
              {data.recentLessons.length === 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-slate-500">You have not completed a lesson yet.</p>
                  <Link href="/learning-path" className="btn-secondary text-xs py-2">
                    Browse Learning Path
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {data.recentLessons.map((rl) => (
                    <div key={rl.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3">
                      <div>
                        <div className="text-sm font-medium">{rl.title}</div>
                        <div className="tamil text-xs text-slate-500">{rl.titleTamil}</div>
                      </div>
                      <span className="text-xs font-semibold text-emerald-600">{rl.level}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="card-surface rounded-2xl p-5 flex items-start justify-between">
      <div>
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
        <div className="mt-1 text-2xl font-bold tracking-tight">{value}</div>
        <div className="mt-0.5 text-xs text-slate-500">{sub}</div>
      </div>
      <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800">{icon}</div>
    </div>
  );
}
