'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, Clock, Volume2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';

interface LevelSummary {
  id: string;
  code: string;
  title: string;
  titleTamil: string;
  description: string;
  vocabMilestone: number;
  totalLessons: number;
  completedLessons: number;
  lessons: Array<{
    id: string;
    slug: string;
    title: string;
    titleTamil: string;
    summary: string;
    summaryTamil: string;
    estimatedMinutes: number;
    xpReward: number;
    completed: boolean;
  }>;
}

interface LessonDetail {
  id: string;
  title: string;
  titleTamil: string;
  summary: string;
  summaryTamil: string;
  xpReward: number;
  completed: boolean;
  contents: Array<{
    id: string;
    contentType: string;
    heading: string;
    bodyEnglish: string;
    bodyTamil: string;
  }>;
}

export default function LearningPathPage() {
  const qc = useQueryClient();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const { data: levels, isLoading } = useQuery({
    queryKey: ['curriculum-levels'],
    queryFn: () => apiRequest<LevelSummary[]>('/curriculum/levels'),
  });

  const lessonQuery = useQuery({
    queryKey: ['lesson', selectedSlug],
    enabled: Boolean(selectedSlug),
    queryFn: () => apiRequest<LessonDetail>(`/lessons/${selectedSlug}`),
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ xp: { xpAwarded: number } }>(`/lessons/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ score: 100 }),
      }),
    onSuccess: (res) => {
      setToast(`Lesson completed!${res.xp.xpAwarded ? ` +${res.xp.xpAwarded} XP earned.` : ''}`);
      qc.invalidateQueries({ queryKey: ['curriculum-levels'] });
      qc.invalidateQueries({ queryKey: ['lesson', selectedSlug] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Learning Path (A1 → C1)</h1>
          <p className="tamil text-sm text-slate-500">
            அடிப்படையிலிருந்து தொழில்முறை ஆங்கிலம் வரை படிப்படியான பாடத்திட்டம்.
          </p>
        </div>

        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
            {toast}
          </div>
        )}

        {isLoading && <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            {levels?.map((lvl) => (
              <section key={lvl.id} className="card-surface rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-lg">{lvl.title}</h2>
                    <p className="tamil text-xs text-slate-500">{lvl.titleTamil}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {lvl.completedLessons}/{lvl.totalLessons} lessons
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {lvl.description} (Milestone target: {lvl.vocabMilestone.toLocaleString()} words)
                </p>
                <div className="space-y-2 pt-1">
                  {lvl.lessons.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => setSelectedSlug(l.slug)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        selectedSlug === l.slug
                          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                          : 'border-[var(--border)] hover:border-indigo-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          {l.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <BookOpen className="h-4 w-4 shrink-0 text-indigo-500" />
                          )}
                          <span className="truncate">{l.title}</span>
                        </div>
                        <div className="tamil mt-0.5 text-xs text-slate-500">{l.titleTamil}</div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3 w-3" /> {l.estimatedMinutes}m
                      </span>
                    </button>
                  ))}
                  {lvl.lessons.length === 0 && (
                    <div className="text-xs text-slate-400 italic py-1">
                      Additional lessons for this level are unlocked via curriculum expansion.
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>

          <div className="lg:col-span-6">
            <div className="card-surface rounded-2xl p-6 sticky top-6">
              {!selectedSlug && (
                <div className="py-16 text-center text-sm text-slate-500">
                  Select a lesson on the left to read bilingual explanations and earn XP.
                </div>
              )}

              {lessonQuery.isLoading && (
                <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
              )}

              {lessonQuery.data && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold">{lessonQuery.data.title}</h2>
                    <p className="tamil text-sm text-indigo-600 dark:text-indigo-400">
                      {lessonQuery.data.titleTamil}
                    </p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {lessonQuery.data.summary}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {lessonQuery.data.contents.map((c) => (
                      <div key={c.id} className="rounded-xl border border-[var(--border)] p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            {c.heading}
                          </span>
                          <button
                            onClick={() => speakEnglish(c.bodyEnglish, { rate: 0.92 })}
                            aria-label="Listen to section"
                            className="rounded p-1 text-slate-400 hover:text-indigo-600"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-sm whitespace-pre-line">{c.bodyEnglish}</p>
                        <p className="tamil text-xs text-slate-500 dark:text-slate-400 whitespace-pre-line">
                          {c.bodyTamil}
                        </p>
                      </div>
                    ))}
                  </div>

                  <button
                    disabled={completeMutation.isPending}
                    onClick={() => completeMutation.mutate(lessonQuery.data.id)}
                    className="btn-primary w-full py-3"
                  >
                    {lessonQuery.data.completed
                      ? 'Completed ✓ (Review Again)'
                      : `Mark Lesson Complete (+${lessonQuery.data.xpReward} XP)`}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
