'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';
import { cn } from '@negu/ui';

interface GrammarSummary {
  id: string;
  slug: string;
  title: string;
  titleTamil: string;
  level: string;
  formula: string;
}

interface GrammarDetail extends GrammarSummary {
  englishExplanation: string;
  tamilExplanation: string;
  grammarRule: string;
  positiveExamples: Array<{ english: string; tamil: string }>;
  negativeExamples: Array<{ english: string; tamil: string }>;
  questionExamples: Array<{ english: string; tamil: string }>;
  commonMistakes: Array<{ wrong: string; right: string; tamilExplanation: string }>;
  speakingPrompt: string;
  exercises: Array<{
    id: string;
    type: string;
    prompt: string;
    promptTamil: string | null;
    options: string[];
    acceptedAnswers: string[];
    tamilExplanation: string;
  }>;
}

interface QuizSummary {
  id: string;
  slug: string;
  title: string;
  titleTamil: string;
  level: string;
  passPercent: number;
}

export default function GrammarPage() {
  const qc = useQueryClient();
  const [selectedSlug, setSelectedSlug] = useState<string>('is-am-are');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, { isCorrect: boolean; expectedAnswers: string[]; tamilExplanation: string }>>({});

  const topicsQuery = useQuery({
    queryKey: ['grammar-topics'],
    queryFn: () => apiRequest<GrammarSummary[]>('/grammar'),
  });

  const detailQuery = useQuery({
    queryKey: ['grammar-detail', selectedSlug],
    queryFn: () => apiRequest<GrammarDetail>(`/grammar/${selectedSlug}`),
  });

  const quizzesQuery = useQuery({
    queryKey: ['quizzes-list'],
    queryFn: () => apiRequest<QuizSummary[]>('/quizzes'),
  });

  const checkMutation = useMutation({
    mutationFn: (payload: { topicSlug: string; exerciseId: string; answer: string }) =>
      apiRequest<{ isCorrect: boolean; expectedAnswers: string[]; tamilExplanation: string }>(
        `/grammar/${payload.topicSlug}/check`,
        {
          method: 'POST',
          body: JSON.stringify({ exerciseId: payload.exerciseId, answer: payload.answer }),
        },
      ),
    onSuccess: (res, vars) => {
      setResults((prev) => ({ ...prev, [vars.exerciseId]: res }));
      if (res.isCorrect) qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<{ attempt: { accuracy: number; correctCount: number; totalQuestions: number; passed: boolean } } | null>(null);

  const quizDetailQuery = useQuery({
    queryKey: ['quiz-detail', activeQuizId],
    enabled: Boolean(activeQuizId),
    queryFn: () =>
      apiRequest<{
        id: string;
        slug: string;
        title: string;
        questions: Array<{ id: string; prompt: string; promptTamil: string | null; options: Array<{ id: string; label: string; value: string }> }>;
      }>(`/quizzes/${activeQuizId}`),
  });

  const submitQuizMutation = useMutation({
    mutationFn: (slug: string) =>
      apiRequest<{ attempt: { accuracy: number; correctCount: number; totalQuestions: number; passed: boolean } }>(
        `/quizzes/${slug}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({
            answers: Object.entries(quizAnswers).map(([questionId, answer]) => ({ questionId, answer })),
          }),
        },
      ),
    onSuccess: (res) => {
      setQuizResult(res);
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const topic = detailQuery.data;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Grammar, Sentences &amp; Quizzes</h1>
          <p className="tamil text-sm text-slate-500">
            எளிய தமிழில் ஆங்கில இலக்கணம் மற்றும் வாக்கிய உருவாக்கப் பயிற்சிகள்.
          </p>
        </div>

        {/* Topic Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {topicsQuery.data?.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setSelectedSlug(t.slug);
                setActiveQuizId(null);
              }}
              className={cn(
                'rounded-xl border px-3.5 py-2 text-xs font-semibold transition',
                selectedSlug === t.slug && !activeQuizId
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-[var(--border)] bg-[var(--surface)] text-slate-700 dark:text-slate-300',
              )}
            >
              {t.level} · {t.title}
            </button>
          ))}
        </div>

        {!activeQuizId && topic && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="card-surface rounded-2xl p-6 space-y-4">
                <div>
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {topic.level}
                  </span>
                  <h2 className="mt-2 text-xl font-bold">{topic.title}</h2>
                  <p className="tamil text-sm text-indigo-600 dark:text-indigo-400">{topic.titleTamil}</p>
                </div>

                <div className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-mono text-emerald-300">
                  Formula: {topic.formula}
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300">{topic.englishExplanation}</p>
                <div className="rounded-xl bg-indigo-50/70 p-4 tamil text-sm text-slate-800 dark:bg-indigo-950/40 dark:text-slate-200">
                  {topic.tamilExplanation}
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Examples</h3>
                  {[...topic.positiveExamples, ...topic.negativeExamples, ...topic.questionExamples].map((ex, i) => (
                    <div key={i} className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] p-3">
                      <div>
                        <div className="text-sm font-medium">{ex.english}</div>
                        <div className="tamil text-xs text-slate-500">{ex.tamil}</div>
                      </div>
                      <button onClick={() => speakEnglish(ex.english)} className="rounded p-1 text-slate-400 hover:text-indigo-600">
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {topic.commonMistakes.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-rose-500">Common Mistakes</h3>
                    {topic.commonMistakes.map((m, i) => (
                      <div key={i} className="rounded-xl bg-rose-50/70 p-3 text-xs dark:bg-rose-950/40 space-y-1">
                        <div>
                          <span className="line-through text-rose-600">{m.wrong}</span> →{' '}
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">{m.right}</span>
                        </div>
                        <div className="tamil text-slate-600 dark:text-slate-300">{m.tamilExplanation}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Exercises */}
            <div className="space-y-4 lg:col-span-5">
              <div className="card-surface rounded-2xl p-5 space-y-4">
                <h3 className="font-bold">Interactive Exercises</h3>
                {topic.exercises.map((ex) => {
                  const res = results[ex.id];
                  return (
                    <div key={ex.id} className="rounded-xl border border-[var(--border)] p-4 space-y-3">
                      <div className="text-sm font-medium">{ex.prompt}</div>
                      {ex.promptTamil && <div className="tamil text-xs text-slate-500">{ex.promptTamil}</div>}

                      {ex.options.length > 0 && ex.type !== 'sentence-order' ? (
                        <div className="flex flex-wrap gap-2">
                          {ex.options.map((opt) => (
                            <button
                              key={opt}
                              onClick={() => setAnswers((p) => ({ ...p, [ex.id]: opt }))}
                              className={cn(
                                'rounded-lg border px-3 py-1.5 text-xs font-semibold',
                                answers[ex.id] === opt ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-[var(--border)]',
                              )}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {ex.type === 'sentence-order' && ex.options.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {ex.options.map((word) => (
                                <button
                                  key={word}
                                  type="button"
                                  onClick={() =>
                                    setAnswers((p) => ({
                                      ...p,
                                      [ex.id]: `${p[ex.id] ?? ''} ${word}`.trim(),
                                    }))
                                  }
                                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700"
                                >
                                  + {word}
                                </button>
                              ))}
                            </div>
                          )}
                          <input
                            className="input-field"
                            placeholder="Type your English answer..."
                            value={answers[ex.id] ?? ''}
                            onChange={(e) => setAnswers((p) => ({ ...p, [ex.id]: e.target.value }))}
                          />
                        </div>
                      )}

                      <button
                        onClick={() =>
                          checkMutation.mutate({
                            topicSlug: topic.slug,
                            exerciseId: ex.id,
                            answer: answers[ex.id] ?? '',
                          })
                        }
                        className="btn-primary py-1.5 px-3.5 text-xs"
                      >
                        Check Answer
                      </button>

                      {res && (
                        <div className={cn('rounded-lg p-3 text-xs space-y-1', res.isCorrect ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300')}>
                          <div className="flex items-center gap-1.5 font-bold">
                            {res.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                            {res.isCorrect ? 'Correct!' : `Expected: ${res.expectedAnswers[0]}`}
                          </div>
                          <div className="tamil">{res.tamilExplanation}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="card-surface rounded-2xl p-5 space-y-3">
                <h3 className="font-bold">Assessments &amp; Quizzes</h3>
                <div className="space-y-2">
                  {quizzesQuery.data?.map((q) => (
                    <button
                      key={q.id}
                      onClick={() => {
                        setActiveQuizId(q.slug);
                        setQuizAnswers({});
                        setQuizResult(null);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] p-3 text-left text-sm hover:border-indigo-400"
                    >
                      <div>
                        <div className="font-semibold">{q.title}</div>
                        <div className="tamil text-xs text-slate-500">{q.titleTamil}</div>
                      </div>
                      <span className="text-xs font-semibold text-indigo-600">{q.level}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Quiz Runner */}
        {activeQuizId && quizDetailQuery.data && (
          <div className="card-surface mx-auto max-w-2xl rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{quizDetailQuery.data.title}</h2>
              <button onClick={() => setActiveQuizId(null)} className="btn-secondary py-1.5 px-3 text-xs">
                Back to Grammar
              </button>
            </div>

            {quizDetailQuery.data.questions.map((q, idx) => (
              <div key={q.id} className="rounded-xl border border-[var(--border)] p-4 space-y-2.5">
                <div className="text-sm font-semibold">
                  {idx + 1}. {q.prompt}
                </div>
                {q.promptTamil && <div className="tamil text-xs text-slate-500">{q.promptTamil}</div>}
                {q.options.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: opt.value }))}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-left text-sm',
                          quizAnswers[q.id] === opt.value
                            ? 'border-indigo-600 bg-indigo-50 font-semibold text-indigo-700'
                            : 'border-[var(--border)]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    className="input-field"
                    placeholder="Type your answer..."
                    value={quizAnswers[q.id] ?? ''}
                    onChange={(e) => setQuizAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  />
                )}
              </div>
            ))}

            <button
              disabled={submitQuizMutation.isPending}
              onClick={() => submitQuizMutation.mutate(quizDetailQuery.data.slug)}
              className="btn-primary w-full py-3"
            >
              Submit Quiz
            </button>

            {quizResult && (
              <div className={cn('rounded-xl p-4 text-center space-y-1', quizResult.attempt.passed ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800')}>
                <div className="text-2xl font-extrabold">{quizResult.attempt.accuracy}%</div>
                <div className="text-sm font-semibold">
                  {quizResult.attempt.correctCount} / {quizResult.attempt.totalQuestions} correct —{' '}
                  {quizResult.attempt.passed ? 'Passed!' : 'Keep practicing!'}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
