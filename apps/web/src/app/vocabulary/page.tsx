'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, CheckCircle2, Eye, Search, Volume2 } from 'lucide-react';
import type { PaginatedResponse, ReviewRating, VocabularyWordDto } from '@negu/shared-types';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';
import { cn } from '@negu/ui';

export default function VocabularyPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'daily' | 'explore'>('daily');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const dailyQuery = useQuery({
    queryKey: ['vocab-daily'],
    queryFn: () =>
      apiRequest<{
        newWords: VocabularyWordDto[];
        dueReviewCount: number;
        dailyTarget: number;
        alreadyStudiedCount: number;
      }>('/vocabulary/daily'),
  });

  const exploreQuery = useQuery({
    queryKey: ['vocab-explore', searchQuery, levelFilter],
    enabled: tab === 'explore',
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: '50' });
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (levelFilter) params.set('level', levelFilter);
      return apiRequest<PaginatedResponse<VocabularyWordDto>>(`/vocabulary/search?${params.toString()}`);
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (payload: { vocabularyId: string; rating: ReviewRating }) =>
      apiRequest<{ status: string; scheduledDays: number; xp: { xpAwarded: number } }>(
        '/vocabulary/review',
        {
          method: 'POST',
          body: JSON.stringify({ ...payload, mode: 'flashcard' }),
        },
      ),
    onSuccess: (res, vars) => {
      setFeedbackBanner(
        `Saved! Status: ${res.status} · Next review in ${res.scheduledDays === 0 ? 'a few minutes' : `${res.scheduledDays}d`}${res.xp.xpAwarded ? ` · +${res.xp.xpAwarded} XP` : ''}`,
      );
      setRevealed(false);
      if (dailyQuery.data && index < dailyQuery.data.newWords.length - 1) {
        setIndex((i) => i + 1);
      } else {
        setIndex(0);
        queryClient.invalidateQueries({ queryKey: ['vocab-daily'] });
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void vars;
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: (payload: { vocabularyId: string; bookmarked: boolean }) =>
      apiRequest('/vocabulary/bookmark', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vocab-daily'] });
      queryClient.invalidateQueries({ queryKey: ['vocab-explore'] });
    },
  });

  const activeWord = dailyQuery.data?.newWords[index];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Vocabulary Engine</h1>
            <p className="tamil text-sm text-slate-500">
              தினமும் புதிய ஆங்கிலச் சொற்களைத் தமிழ் அர்த்தம் மற்றும் உச்சரிப்புடன் கற்றுக்கொள்ளுங்கள்.
            </p>
          </div>
          <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
            <button
              onClick={() => setTab('daily')}
              className={cn('rounded-lg px-4 py-1.5 text-sm font-semibold transition', tab === 'daily' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300')}
            >
              Daily New Words
            </button>
            <button
              onClick={() => setTab('explore')}
              className={cn('rounded-lg px-4 py-1.5 text-sm font-semibold transition', tab === 'explore' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300')}
            >
              Browse All
            </button>
          </div>
        </div>

        {feedbackBanner && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
        )}

        {tab === 'daily' && (
          <div className="mx-auto max-w-2xl space-y-4">
            {dailyQuery.isLoading && (
              <div className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
            )}

            {dailyQuery.data && !activeWord && (
              <div className="card-surface rounded-2xl p-10 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <h2 className="text-xl font-bold">You have reviewed all available new words!</h2>
                <p className="text-sm text-slate-500">
                  Total words studied: {dailyQuery.data.alreadyStudiedCount}. Head to Revision or Browse All to keep practicing.
                </p>
                <button onClick={() => setTab('explore')} className="btn-primary">
                  Explore Vocabulary Bank
                </button>
              </div>
            )}

            {activeWord && (
              <>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>
                    Card {index + 1} of {dailyQuery.data?.newWords.length} new words
                  </span>
                  <span>
                    {activeWord.level} · {activeWord.categoryName}
                  </span>
                </div>

                <div className="card-surface rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="inline-block rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {activeWord.partOfSpeech}
                      </span>
                      <h2 className="mt-2 text-4xl font-extrabold tracking-tight">{activeWord.word}</h2>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                        {activeWord.ipa && <span className="font-mono">{activeWord.ipa}</span>}
                        {activeWord.tamilPronunciation && (
                          <span className="tamil font-medium text-indigo-600 dark:text-indigo-400">
                            {activeWord.tamilPronunciation}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => speakEnglish(activeWord.word)}
                        aria-label={`Listen to ${activeWord.word}`}
                        className="btn-secondary p-2.5"
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() =>
                          bookmarkMutation.mutate({
                            vocabularyId: activeWord.id,
                            bookmarked: !activeWord.isBookmarked,
                          })
                        }
                        aria-label="Bookmark word"
                        className={cn(
                          'btn-secondary p-2.5',
                          activeWord.isBookmarked && 'border-amber-400 text-amber-500',
                        )}
                      >
                        <Bookmark className={cn('h-5 w-5', activeWord.isBookmarked && 'fill-current')} />
                      </button>
                    </div>
                  </div>

                  {!revealed ? (
                    <button
                      onClick={() => setRevealed(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 py-8 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300"
                    >
                      <Eye className="h-4 w-4" /> Reveal Tamil Meaning &amp; Examples
                    </button>
                  ) : (
                    <div className="space-y-5 border-t border-[var(--border)] pt-5">
                      <div className="rounded-xl bg-indigo-50/70 p-4 dark:bg-indigo-950/40">
                        <div className="tamil text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                          {activeWord.tamilMeaning}
                        </div>
                        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                          {activeWord.englishDefinition}
                        </p>
                      </div>

                      {activeWord.examples.length > 0 && (
                        <div className="space-y-2.5">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            Example Sentences
                          </h3>
                          {activeWord.examples.map((ex, i) => (
                            <div key={i} className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] p-3.5">
                              <div>
                                <p className="text-sm font-medium">{ex.english}</p>
                                <p className="tamil mt-0.5 text-xs text-slate-500">{ex.tamil}</p>
                              </div>
                              <button
                                onClick={() => speakEnglish(ex.english, { rate: 0.9 })}
                                aria-label="Listen to example"
                                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        {activeWord.synonyms.length > 0 && (
                          <div>
                            <span className="font-bold text-slate-400">Synonyms: </span>
                            <span>{activeWord.synonyms.join(', ')}</span>
                          </div>
                        )}
                        {activeWord.collocations.length > 0 && (
                          <div>
                            <span className="font-bold text-slate-400">Common Use: </span>
                            <span>{activeWord.collocations.join(' · ')}</span>
                          </div>
                        )}
                      </div>

                      {activeWord.commonMistakes && (
                        <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                          <strong>Tip:</strong> {activeWord.commonMistakes}
                        </div>
                      )}

                      <div className="space-y-2 pt-2">
                        <p className="text-xs font-medium text-center text-slate-500">
                          How well did you know this word?
                        </p>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          {(
                            [
                              { rating: 'AGAIN', label: 'Again', sub: 'Need Practice', cls: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300' },
                              { rating: 'HARD', label: 'Hard', sub: 'Tricky', cls: 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300' },
                              { rating: 'GOOD', label: 'Good', sub: 'Learned', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-300' },
                              { rating: 'EASY', label: 'Easy', sub: 'I Know This', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300' },
                            ] as const
                          ).map((btn) => (
                            <button
                              key={btn.rating}
                              disabled={reviewMutation.isPending}
                              onClick={() =>
                                reviewMutation.mutate({
                                  vocabularyId: activeWord.id,
                                  rating: btn.rating,
                                })
                              }
                              className={cn('rounded-xl border px-3 py-2.5 text-center transition disabled:opacity-50', btn.cls)}
                            >
                              <div className="text-sm font-bold">{btn.label}</div>
                              <div className="text-[11px] opacity-80">{btn.sub}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'explore' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  className="input-field pl-10"
                  placeholder="Search English word or Tamil meaning..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <select className="input-field sm:w-44" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
                <option value="">All Levels</option>
                <option value="A1">A1 – Beginner</option>
                <option value="A2">A2 – Elementary</option>
                <option value="B1">B1 – Intermediate</option>
                <option value="B2">B2 – Upper Int.</option>
                <option value="C1">C1 – Advanced</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {exploreQuery.data?.items.map((w) => (
                <div key={w.id} className="card-surface rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold">{w.word}</h3>
                      <div className="text-xs text-slate-500">{w.partOfSpeech} · {w.level}</div>
                    </div>
                    <button
                      onClick={() => speakEnglish(w.word)}
                      aria-label={`Play ${w.word}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="tamil font-semibold text-indigo-700 dark:text-indigo-300">
                    {w.tamilMeaning}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{w.englishDefinition}</p>
                  <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400">
                    <span>{w.categoryName}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {w.userStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
