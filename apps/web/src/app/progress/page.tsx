'use client';

import { useQuery } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';

interface ProgressPayload {
  progress: {
    totalXp: number;
    wordsIntroduced: number;
    wordsMastered: number;
    lessonsCompleted: number;
    quizzesCompleted: number;
    speakingSessions: number;
    listeningSessions: number;
  } | null;
  streak: { currentStreak: number; longestStreak: number } | null;
  recentXp: Array<{ id: string; eventType: string; points: number; dateKey: string }>;
  quizHistory: Array<{ id: string; accuracy: number; passed: boolean; submittedAt: string; quiz: { title: string; level: string } }>;
  vocabBreakdown: Array<{ status: string; _count: { status: number } }>;
}

export default function ProgressPage() {
  const { data } = useQuery({
    queryKey: ['progress-detail'],
    queryFn: () => apiRequest<ProgressPayload>('/progress'),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-indigo-600" /> Learning Progress &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500">All numbers come directly from your persisted learning records.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total XP', val: data?.progress?.totalXp ?? 0 },
            { label: 'Words Introduced', val: data?.progress?.wordsIntroduced ?? 0 },
            { label: 'Lessons Completed', val: data?.progress?.lessonsCompleted ?? 0 },
            { label: 'Speaking Attempts', val: data?.progress?.speakingSessions ?? 0 },
          ].map((s) => (
            <div key={s.label} className="card-surface rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500">{s.label}</div>
              <div className="mt-1 text-3xl font-extrabold">{s.val}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface rounded-2xl p-5 space-y-3">
            <h2 className="font-bold">Quiz Attempt History</h2>
            {data?.quizHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No quizzes submitted yet.</p>
            ) : (
              <div className="space-y-2">
                {data?.quizHistory.map((q) => (
                  <div key={q.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3 text-sm">
                    <div>
                      <div className="font-semibold">{q.quiz.title}</div>
                      <div className="text-xs text-slate-500">{q.quiz.level}</div>
                    </div>
                    <span className={`font-bold ${q.passed ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {q.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface rounded-2xl p-5 space-y-3">
            <h2 className="font-bold">Recent XP Ledger</h2>
            {data?.recentXp.length === 0 ? (
              <p className="text-xs text-slate-500">Complete an activity to earn your first XP.</p>
            ) : (
              <div className="space-y-2">
                {data?.recentXp.map((x) => (
                  <div key={x.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3 text-xs">
                    <span className="font-semibold">{x.eventType.replace(/_/g, ' ')}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400">{x.dateKey}</span>
                      <span className="font-bold text-emerald-600">+{x.points} XP</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
