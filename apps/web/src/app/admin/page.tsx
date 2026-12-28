'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';

interface AdminOverview {
  users: number;
  vocabulary: { approved: number; pendingReview: number };
  lessons: number;
  grammarTopics: number;
  quizzes: number;
  scenarios: number;
  reviewsPending: number;
}

export default function AdminPage() {
  const qc = useQueryClient();
  const [word, setWord] = useState('');
  const [tamilMeaning, setTamilMeaning] = useState('');
  const [englishDefinition, setEnglishDefinition] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [exampleTa, setExampleTa] = useState('');
  const [msg, setMsg] = useState('');

  const overviewQuery = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiRequest<AdminOverview>('/admin/overview'),
  });

  const addVocabMutation = useMutation({
    mutationFn: () =>
      apiRequest('/admin/vocabulary', {
        method: 'POST',
        body: JSON.stringify({
          word,
          lemma: word.toLowerCase().trim(),
          partOfSpeech: 'noun',
          level: 'A1',
          tamilMeaning,
          englishDefinition,
          categorySlug: 'daily-life',
          difficulty: 1,
          examples: [{ english: exampleEn, tamil: exampleTa }],
          status: 'APPROVED',
        }),
      }),
    onSuccess: () => {
      setWord('');
      setTamilMeaning('');
      setEnglishDefinition('');
      setExampleEn('');
      setExampleTa('');
      setMsg('Vocabulary word added and approved.');
      qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : 'Failed to add word'),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Shield className="h-6 w-6 text-indigo-600" /> Admin Panel
          </h1>
          <p className="text-sm text-slate-500">Manage curated vocabulary, curriculum content, and aggregate metrics.</p>
        </div>

        {overviewQuery.isError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Administrator access is required to view this page.
          </div>
        )}

        {overviewQuery.data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Users', value: overviewQuery.data.users },
                { label: 'Approved Words', value: overviewQuery.data.vocabulary.approved },
                { label: 'Lessons & Grammar', value: overviewQuery.data.lessons + overviewQuery.data.grammarTopics },
                { label: 'Pending Reviews', value: overviewQuery.data.reviewsPending },
              ].map((s) => (
                <div key={s.label} className="card-surface rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-500">{s.label}</div>
                  <div className="mt-1 text-3xl font-extrabold">{s.value}</div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addVocabMutation.mutate();
              }}
              className="card-surface rounded-2xl p-6 space-y-4 max-w-2xl"
            >
              <h2 className="font-bold">Add Validated Vocabulary Word</h2>
              {msg && <div className="text-xs font-semibold text-indigo-600">{msg}</div>}
              <div className="grid gap-3 sm:grid-cols-2">
                <input required className="input-field" placeholder="English word" value={word} onChange={(e) => setWord(e.target.value)} />
                <input required className="input-field" placeholder="Tamil meaning" value={tamilMeaning} onChange={(e) => setTamilMeaning(e.target.value)} />
              </div>
              <input required className="input-field" placeholder="Simple English definition" value={englishDefinition} onChange={(e) => setEnglishDefinition(e.target.value)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <input required className="input-field" placeholder="Example sentence (English)" value={exampleEn} onChange={(e) => setExampleEn(e.target.value)} />
                <input required className="input-field" placeholder="Example translation (Tamil)" value={exampleTa} onChange={(e) => setExampleTa(e.target.value)} />
              </div>
              <button type="submit" disabled={addVocabMutation.isPending} className="btn-primary">
                Add to Approved Curriculum
              </button>
            </form>
          </>
        )}
      </div>
    </AppShell>
  );
}
