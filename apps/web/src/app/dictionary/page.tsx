'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookmarkPlus, Search, Trash2, Volume2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';

interface DictItem {
  id: string;
  word: string;
  partOfSpeech: string;
  level: string;
  tamilMeaning: string;
  englishDefinition: string;
  ipa: string | null;
  tamilPronunciation: string | null;
  synonyms: string[];
  examples: Array<{ english: string; tamil: string }>;
}

interface SavedWord {
  id: string;
  word: string;
  tamilMeaning: string;
  exampleSentence: string | null;
  notes: string | null;
}

export default function DictionaryPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');

  const searchQuery = useQuery({
    queryKey: ['dict-search', q],
    queryFn: () =>
      apiRequest<{ items: DictItem[] }>(`/dictionary/search?q=${encodeURIComponent(q)}`),
  });

  const wordbookQuery = useQuery({
    queryKey: ['wordbook'],
    queryFn: () => apiRequest<{ words: SavedWord[] }>('/wordbook'),
  });

  const saveMutation = useMutation({
    mutationFn: (item: DictItem) =>
      apiRequest('/wordbook', {
        method: 'POST',
        body: JSON.stringify({
          vocabularyId: item.id,
          word: item.word,
          tamilMeaning: item.tamilMeaning,
          englishDefinition: item.englishDefinition,
          exampleSentence: item.examples[0]?.english,
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wordbook'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/wordbook/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wordbook'] }),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">English–Tamil Dictionary &amp; Wordbook</h1>
          <p className="tamil text-sm text-slate-500">
            ஆங்கிலம் அல்லது தமிழில் தேடுங்கள்; முக்கியச் சொற்களை உங்கள் wordbook-இல் சேமியுங்கள்.
          </p>
        </div>

        <div className="relative max-w-xl">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            placeholder="Search English word or Tamil meaning (e.g. improve, மேம்படுத்துதல்)..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Dictionary Results ({searchQuery.data?.items.length ?? 0})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {searchQuery.data?.items.map((item) => (
                <div key={item.id} className="card-surface rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold">{item.word}</h3>
                      <div className="text-xs text-slate-500">
                        {item.partOfSpeech} · {item.level} {item.ipa ? `· ${item.ipa}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => speakEnglish(item.word)} className="rounded p-1.5 text-slate-400 hover:text-indigo-600">
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => saveMutation.mutate(item)} title="Save to Wordbook" className="rounded p-1.5 text-slate-400 hover:text-emerald-600">
                        <BookmarkPlus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="tamil font-semibold text-indigo-700 dark:text-indigo-300">{item.tamilMeaning}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{item.englishDefinition}</p>
                  {item.examples[0] && (
                    <div className="border-t border-[var(--border)] pt-2 text-xs">
                      <div className="font-medium">{item.examples[0].english}</div>
                      <div className="tamil text-slate-500">{item.examples[0].tamil}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 lg:col-span-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              My Wordbook ({wordbookQuery.data?.words.length ?? 0})
            </h2>
            <div className="card-surface rounded-2xl p-4 space-y-2.5">
              {wordbookQuery.data?.words.length === 0 && (
                <p className="text-xs text-slate-500">
                  Save words from Dictionary or AI Tutor to build your personal wordbook.
                </p>
              )}
              {wordbookQuery.data?.words.map((w) => (
                <div key={w.id} className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] p-3 text-xs">
                  <div>
                    <div className="font-bold text-sm">{w.word}</div>
                    <div className="tamil text-indigo-600 dark:text-indigo-400">{w.tamilMeaning}</div>
                  </div>
                  <button onClick={() => deleteMutation.mutate(w.id)} aria-label="Remove saved word" className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
