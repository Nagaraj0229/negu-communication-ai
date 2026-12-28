'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Eye, Volume2, XCircle } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';
import { cn } from '@negu/ui';

interface ListeningExercise {
  id: string;
  title: string;
  titleTamil: string;
  difficulty: string;
  level: string;
  type: string;
  audioScript: string;
  tamilTranslation: string;
  question: string;
  options: string[];
}

export default function ListeningPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [speed, setSpeed] = useState(0.95);
  const [showScript, setShowScript] = useState(false);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<{ isCorrect: boolean; acceptedAnswers: string[]; explanationTamil: string; audioScript: string } | null>(null);

  const { data: exercises } = useQuery({
    queryKey: ['listening-exercises'],
    queryFn: () => apiRequest<ListeningExercise[]>('/listening/exercises'),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: { exerciseId: string; userAnswer: string; playbackSpeed: number; usedTranscript: boolean }) =>
      apiRequest<{ isCorrect: boolean; acceptedAnswers: string[]; explanationTamil: string; audioScript: string }>(
        '/listening/attempts',
        { method: 'POST', body: JSON.stringify(payload) },
      ),
    onSuccess: (res) => {
      setResult(res);
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const active = exercises?.find((e) => e.id === selectedId) ?? exercises?.[0];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Listening Practice</h1>
          <p className="tamil text-sm text-slate-500">
            ஆங்கில உரையாடல்களைக் கேட்டுப் புரிந்துகொள்ளும் திறனை வளர்த்துக்கொள்ளுங்கள்.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {exercises?.map((ex) => (
              <button
                key={ex.id}
                onClick={() => {
                  setSelectedId(ex.id);
                  setShowScript(false);
                  setAnswer('');
                  setResult(null);
                }}
                className={cn(
                  'w-full rounded-xl border p-3.5 text-left transition',
                  active?.id === ex.id ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40' : 'border-[var(--border)] bg-[var(--surface)]',
                )}
              >
                <div className="text-xs font-semibold uppercase text-indigo-600">{ex.difficulty} · {ex.level}</div>
                <div className="text-sm font-semibold mt-0.5">{ex.title}</div>
                <div className="tamil text-xs text-slate-500">{ex.titleTamil}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8">
            {active && (
              <div className="card-surface rounded-2xl p-6 space-y-5">
                <div>
                  <h2 className="text-xl font-bold">{active.title}</h2>
                  <p className="tamil text-sm text-slate-500">{active.titleTamil}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                  <button onClick={() => speakEnglish(active.audioScript, { rate: speed })} className="btn-primary">
                    <Volume2 className="h-4 w-4" /> Play Audio
                  </button>
                  <select className="input-field w-32 py-2" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                    <option value={0.75}>0.75x</option>
                    <option value={0.95}>0.95x</option>
                    <option value={1.1}>1.1x</option>
                  </select>
                  <button onClick={() => setShowScript((s) => !s)} className="btn-secondary text-xs">
                    <Eye className="h-3.5 w-3.5" /> {showScript ? 'Hide' : 'Show'} Transcript
                  </button>
                </div>

                {showScript && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-1 dark:border-indigo-900 dark:bg-indigo-950/40">
                    <p className="text-sm font-medium">{active.audioScript}</p>
                    <p className="tamil text-xs text-slate-600 dark:text-slate-300">{active.tamilTranslation}</p>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="font-semibold text-sm">{active.question}</div>
                  {active.options.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {active.options.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => setAnswer(opt)}
                          className={cn(
                            'rounded-xl border px-3.5 py-2.5 text-left text-sm',
                            answer === opt ? 'border-indigo-600 bg-indigo-50 font-semibold text-indigo-700' : 'border-[var(--border)]',
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      className="input-field"
                      placeholder="Type the sentence you heard..."
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                    />
                  )}

                  <button
                    disabled={!answer.trim() || submitMutation.isPending}
                    onClick={() =>
                      submitMutation.mutate({
                        exerciseId: active.id,
                        userAnswer: answer,
                        playbackSpeed: speed,
                        usedTranscript: showScript,
                      })
                    }
                    className="btn-primary"
                  >
                    Submit Answer
                  </button>
                </div>

                {result && (
                  <div className={cn('rounded-xl p-4 text-sm space-y-1', result.isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800')}>
                    <div className="flex items-center gap-2 font-bold">
                      {result.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {result.isCorrect ? 'Correct!' : `Correct answer: ${result.acceptedAnswers[0]}`}
                    </div>
                    <div className="tamil text-xs">{result.explanationTamil}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
