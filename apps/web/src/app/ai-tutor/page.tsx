'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookmarkPlus, Bot, Send, Sparkles, Trash2, Volume2 } from 'lucide-react';
import type { AiTutorStructuredResponse } from '@negu/shared-types';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';
import { cn } from '@negu/ui';

interface TutorSession {
  id: string;
  title: string;
  mode: string;
  messages: Array<{
    id: string;
    role: string;
    content: string;
    structuredResponse: AiTutorStructuredResponse | null;
  }>;
}

export default function AiTutorPage() {
  const qc = useQueryClient();
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [mode, setMode] = useState<'tutor' | 'grammar-fix' | 'professional' | 'interview'>('tutor');
  const [message, setMessage] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const statusQuery = useQuery({
    queryKey: ['ai-status'],
    queryFn: () =>
      apiRequest<{ activeProvider: string; model: string | null; note: string }>('/ai-tutor/status'),
  });

  const historyQuery = useQuery({
    queryKey: ['ai-history'],
    queryFn: () => apiRequest<TutorSession[]>('/ai-tutor/history'),
  });

  const chatMutation = useMutation({
    mutationFn: (payload: { sessionId?: string; message: string; mode: string }) =>
      apiRequest<{ sessionId: string; response: AiTutorStructuredResponse }>('/ai-tutor/chat', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      setSessionId(res.sessionId);
      setMessage('');
      qc.invalidateQueries({ queryKey: ['ai-history'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const saveWordMutation = useMutation({
    mutationFn: (w: { word: string; tamilMeaning: string; example: string }) =>
      apiRequest('/wordbook', {
        method: 'POST',
        body: JSON.stringify({
          word: w.word,
          tamilMeaning: w.tamilMeaning,
          exampleSentence: w.example,
        }),
      }),
    onSuccess: (_res, vars) => {
      setSavedNotice(`Saved "${vars.word}" to your personal wordbook!`);
      setTimeout(() => setSavedNotice(''), 3000);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/ai-tutor/sessions/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setSessionId(undefined);
      qc.invalidateQueries({ queryKey: ['ai-history'] });
    },
  });

  const activeSession = historyQuery.data?.find((s) => s.id === sessionId);

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Bot className="h-6 w-6 text-indigo-600" /> Negu English Tutor
            </h1>
            <p className="tamil text-sm text-slate-500">
              English, Tamil, அல்லது Tanglish-இல் எழுதுங்கள் — உடனடி இலக்கணத் திருத்தம் கிடைக்கும்.
            </p>
          </div>
          {statusQuery.data && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold">
              <span className={cn('h-2 w-2 rounded-full', statusQuery.data.activeProvider === 'fallback' ? 'bg-amber-500' : 'bg-emerald-500')} />
              {statusQuery.data.activeProvider === 'fallback' ? 'Rule-Based Fallback Tutor' : `${statusQuery.data.activeProvider}: ${statusQuery.data.model}`}
            </div>
          )}
        </div>

        {savedNotice && (
          <div className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 border border-emerald-200">
            {savedNotice}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* History Sidebar */}
          <div className="space-y-2 lg:col-span-3">
            <button onClick={() => setSessionId(undefined)} className="btn-secondary w-full text-xs">
              + New Tutor Chat
            </button>
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
              {historyQuery.data?.map((s) => (
                <div
                  key={s.id}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs transition',
                    sessionId === s.id ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40' : 'border-[var(--border)] bg-[var(--surface)]',
                  )}
                >
                  <button onClick={() => setSessionId(s.id)} className="truncate flex-1 text-left font-medium">
                    {s.title}
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(s.id)}
                    aria-label="Delete chat"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Chat Area */}
          <div className="card-surface rounded-2xl flex flex-col min-h-[540px] lg:col-span-9">
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] p-3">
              {(['tutor', 'grammar-fix', 'professional', 'interview'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-semibold capitalize',
                    mode === m ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  {m.replace('-', ' ')}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!activeSession && (
                <div className="py-12 text-center space-y-3">
                  <Sparkles className="mx-auto h-8 w-8 text-indigo-400" />
                  <p className="text-sm font-medium">Try one of these sentences:</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      'I am go to office yesterday.',
                      'Today I completed API and testing pending',
                      'enaku help venum',
                      'I am having doubt in this code',
                    ].map((sample) => (
                      <button
                        key={sample}
                        onClick={() => setMessage(sample)}
                        className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeSession?.messages.map((m) => {
                if (m.role === 'user') {
                  return (
                    <div key={m.id} className="ml-auto max-w-[80%] rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm text-white">
                      {m.content}
                    </div>
                  );
                }

                const s = m.structuredResponse;
                if (!s) return null;

                return (
                  <div key={m.id} className="max-w-[92%] rounded-2xl border border-[var(--border)] bg-slate-50/70 p-4 space-y-3 dark:bg-slate-800/50">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                          {s.isGrammaticallyCorrect ? 'Natural Sentence' : 'Corrected Sentence'}
                        </div>
                        <div className="mt-0.5 text-base font-bold">{s.correctedSentence}</div>
                      </div>
                      <button onClick={() => speakEnglish(s.correctedSentence)} className="rounded p-1.5 text-slate-400 hover:text-indigo-600">
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="tamil text-sm font-medium text-indigo-700 dark:text-indigo-300">
                      {s.tamilMeaning}
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      <p>{s.simpleExplanation}</p>
                      <p className="tamil text-slate-500 dark:text-slate-400">{s.tamilExplanation}</p>
                    </div>

                    {s.newVocabulary.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase text-slate-400">New Vocabulary</div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {s.newVocabulary.map((nv, i) => (
                            <div key={i} className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs">
                              <div>
                                <div className="font-bold">{nv.word} — <span className="tamil font-normal text-indigo-600">{nv.tamilMeaning}</span></div>
                                <div className="text-slate-500 mt-0.5">{nv.example}</div>
                              </div>
                              <button
                                onClick={() => saveWordMutation.mutate(nv)}
                                title="Add to My Wordbook"
                                className="shrink-0 rounded p-1 text-indigo-500 hover:bg-indigo-50"
                              >
                                <BookmarkPlus className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl bg-indigo-50/70 px-3 py-2 text-xs font-medium text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200">
                      <strong>Follow-up:</strong> {s.followUpQuestion}
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (message.trim()) {
                  chatMutation.mutate({ sessionId, message: message.trim(), mode });
                }
              }}
              className="flex gap-2 border-t border-[var(--border)] p-3"
            >
              <input
                className="input-field flex-1"
                placeholder="Type in English, Tamil, or Tanglish..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <button type="submit" disabled={!message.trim() || chatMutation.isPending} className="btn-primary px-4">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
