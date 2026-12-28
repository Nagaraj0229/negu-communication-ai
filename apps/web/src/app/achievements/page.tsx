'use client';

import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { cn } from '@negu/ui';

interface AchievementItem {
  id: string;
  slug: string;
  title: string;
  titleTamil: string;
  description: string;
  xpBonus: number;
  earned: boolean;
  earnedAt: string | null;
}

export default function AchievementsPage() {
  const { data } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => apiRequest<AchievementItem[]>('/achievements'),
  });

  const earnedCount = data?.filter((a) => a.earned).length ?? 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Award className="h-6 w-6 text-amber-500" /> Achievements &amp; Badges
            </h1>
            <p className="tamil text-sm text-slate-500">உங்கள் தொடர் முயற்சிகளுக்கான விருதுகள் மற்றும் சாதனைகள்.</p>
          </div>
          <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
            {earnedCount} / {data?.length ?? 0} Unlocked
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((a) => (
            <div
              key={a.id}
              className={cn(
                'card-surface rounded-2xl p-5 space-y-2',
                a.earned ? 'border-emerald-300 dark:border-emerald-800' : 'opacity-75',
              )}
            >
              <div className="flex items-center justify-between">
                <div className={cn('rounded-xl p-2.5', a.earned ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50' : 'bg-slate-100 text-slate-400 dark:bg-slate-800')}>
                  {a.earned ? <CheckCircle2 className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                </div>
                <span className="text-xs font-bold text-indigo-600">+{a.xpBonus} XP</span>
              </div>
              <h2 className="font-bold text-base pt-1">{a.title}</h2>
              <div className="tamil text-xs text-indigo-600 dark:text-indigo-400">{a.titleTamil}</div>
              <p className="text-xs text-slate-500">{a.description}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
