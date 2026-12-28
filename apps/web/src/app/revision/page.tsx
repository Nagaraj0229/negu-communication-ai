'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Eye, RefreshCw, Volume2 } from 'lucide-react';
import type { ReviewRating } from '@negu/shared-types';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';
import { cn } from '@negu/ui';

interface DueItem {
  userVocabularyId: string;
  status: string;
  masteryLevel: number;
  reviewCount: number;
  word: {
    id: string;
    word: string;
    partOfSpeech: string;
    tamilMeaning: string;
    englishDefinition: string;
    ipa: string | null;
    tamilPronunciation: string | null;
    examples: Array<{ english: string; tamil: string }>;
  };
}

export default function RevisionPage() {
  const qc = useQueryClient();
  const [revealed, setRevealed] = useState(false);

  const dueQuery = useQuery({
    queryKey: ['revision-due'],
    queryFn: () =>
      apiRequest<{ dueCount: number; overdueCount: number; items: DueItem[] }>('/revision/due'),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: { vocabularyId: string; rating: ReviewRating }) =>
      apiRequest('/revision/submit', {
        method: 'POST',
        body: JSON.stringify({ ...payload, mode: 'revision' }),
      }),
    onSuccess: () => {
      setRevealed(false);
      qc.invalidateQueries({ queryKey: ['revision-due'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const current = dueQuery.data?.items[0];

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <RefreshCw className="h-6 w-6 text-indigo-600" /> Spaced Repetition Queue
            </h1>
            <p className="tamil text-sm text-slate-500">
              மறப்பதற்கு முன்பே சரியான நேரத்தில் சொற்களை மீள்பார்வை செய்யுங்கள் (FSRS).
            </p>
          </div>
          <span className="rounded-xl bg-indigo-50 px-3 py-1.5 text-sm font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            {dueQuery.data?.dueCount ?? 0} due
          </span>
        </div>

        {dueQuery.isLoading && <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />}

        {dueQuery.data && !current && (
          <div className="card-surface rounded-2xl p-10 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h2 className="text-xl font-bold">All caught up!</h2>
            <p className="text-sm text-slate-500">
              No vocabulary words are due for review right now. Learn new words to keep your FSRS queue active!
            </p>
            <Link href="/vocabulary" className="btn-primary">
              Learn New Vocabulary
            </Link>
          </div>
        )}

        {current && (
          <div className="card-surface rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  {current.status} · Mastery {current.masteryLevel}% · Reviewed {current.reviewCount}x
                </div>
                <h2 className="mt-2 text-4xl font-extrabold">{current.word.word}</h2>
                <div className="mt-1 text-sm text-slate-500">
                  {current.word.ipa} {current.word.tamilPronunciation && `· ${current.word.tamilPronunciation}`}
                </div>
              </div>
              <button onClick={() => speakEnglish(current.word.word)} className="btn-secondary p-2.5">
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            {!revealed ? (
              <button
                onClick={() => setRevealed(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-200 py-8 text-sm font-semibold text-indigo-700 hover:bg-indigo-50/50 dark:border-indigo-900 dark:text-indigo-300"
              >
                <Eye className="h-4 w-4" /> Show Meaning
              </button>
            ) : (
              <div className="space-y-4 border-t border-[var(--border)] pt-5">
                <div className="rounded-xl bg-indigo-50/70 p-4 dark:bg-indigo-950/40">
                  <div className="tamil text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                    {current.word.tamilMeaning}
                  </div>
                  <p className="text-sm mt-1">{current.word.englishDefinition}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(
                    [
                      { rating: 'AGAIN', label: 'Again', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
                      { rating: 'HARD', label: 'Hard', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
                      { rating: 'GOOD', label: 'Good', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
                      { rating: 'EASY', label: 'Easy', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.rating}
                      disabled={submitMutation.isPending}
                      onClick={() => submitMutation.mutate({ vocabularyId: current.word.id, rating: b.rating })}
                      className={cn('rounded-xl border py-3 text-sm font-bold transition hover:brightness-95', b.cls)}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
