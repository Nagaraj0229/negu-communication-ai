'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Send, Volume2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';
import { cn } from '@negu/ui';

interface Scenario {
  id: string;
  slug: string;
  title: string;
  titleTamil: string;
  category: string;
  level: string;
  situation: string;
  situationTamil: string;
  objective: string;
  suggestedVocabulary: string[];
  starterPrompt: string;
  starterTamil: string;
  isProfessional: boolean;
}

interface SessionMessage {
  id: string;
  role: string;
  content: string;
  correctedContent?: string | null;
  tamilExplanation?: string | null;
}

export default function ConversationsPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [input, setInput] = useState('');

  const { data: scenarios } = useQuery({
    queryKey: ['conversation-scenarios'],
    queryFn: () => apiRequest<Scenario[]>('/conversations/scenarios'),
  });

  const startMutation = useMutation({
    mutationFn: (scenario: Scenario) =>
      apiRequest<{ id: string; messages: SessionMessage[] }>('/conversations/sessions', {
        method: 'POST',
        body: JSON.stringify({ scenarioId: scenario.id }),
      }),
    onSuccess: (res, scenario) => {
      setActiveScenario(scenario);
      setSessionId(res.id);
      setMessages(res.messages);
    },
  });

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      apiRequest<{ userMessage: SessionMessage; partnerMessage: SessionMessage }>('/conversations/messages', {
        method: 'POST',
        body: JSON.stringify({ sessionId, content }),
      }),
    onSuccess: (res) => {
      setMessages((prev) => [...prev, res.userMessage, res.partnerMessage]);
      setInput('');
    },
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Real-Life Conversation Role-Play</h1>
          <p className="tamil text-sm text-slate-500">
            அன்றாட மற்றும் அலுவலகச் சூழ்நிலைகளில் ஆங்கிலத்தில் பேசப் பயிற்சி செய்யுங்கள்.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {scenarios?.map((s) => (
              <button
                key={s.id}
                onClick={() => startMutation.mutate(s)}
                className={cn(
                  'w-full rounded-xl border p-4 text-left transition',
                  activeScenario?.id === s.id ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40' : 'border-[var(--border)] bg-[var(--surface)]',
                )}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-indigo-600">
                  <span>{s.category}</span>
                  <span>{s.level}</span>
                </div>
                <div className="mt-1 font-semibold text-sm">{s.title}</div>
                <div className="tamil text-xs text-slate-500">{s.titleTamil}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8">
            {!activeScenario ? (
              <div className="card-surface rounded-2xl p-12 text-center text-sm text-slate-500">
                Choose a conversation scenario on the left to start role-playing.
              </div>
            ) : (
              <div className="card-surface rounded-2xl flex flex-col h-[560px]">
                <div className="border-b border-[var(--border)] p-4 space-y-1">
                  <div className="font-bold">{activeScenario.title}</div>
                  <p className="text-xs text-slate-500">{activeScenario.situation}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeScenario.suggestedVocabulary.map((w) => (
                      <span key={w} className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        {w}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((m) => (
                    <div key={m.id} className={cn('flex flex-col max-w-[85%] rounded-2xl p-3.5 text-sm space-y-1', m.role === 'user' ? 'ml-auto bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800')}>
                      <div className="flex items-start justify-between gap-2">
                        <span>{m.content}</span>
                        {m.role === 'partner' && (
                          <button onClick={() => speakEnglish(m.content)} className="shrink-0 opacity-70 hover:opacity-100">
                            <Volume2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      {m.correctedContent && m.correctedContent !== m.content && (
                        <div className="text-xs rounded-lg bg-white/15 px-2.5 py-1.5">
                          <strong>Better:</strong> {m.correctedContent}
                        </div>
                      )}
                      {m.tamilExplanation && (
                        <div className={cn('tamil text-xs', m.role === 'user' ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400')}>
                          {m.tamilExplanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (input.trim() && sessionId) sendMutation.mutate(input.trim());
                  }}
                  className="flex gap-2 border-t border-[var(--border)] p-3"
                >
                  <input
                    className="input-field flex-1"
                    placeholder="Reply in English (or Tanglish)..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <button type="submit" disabled={!input.trim() || sendMutation.isPending} className="btn-primary px-4">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
