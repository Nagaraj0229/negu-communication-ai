'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, Trash2 } from 'lucide-react';
import type { AccentPreference, ExplanationLanguage, ThemeMode } from '@negu/shared-types';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';

export default function SettingsPage() {
  const router = useRouter();
  const { setTheme, theme, logout, fetchMe } = useAuthStore();
  const [dailyMinutes, setDailyMinutes] = useState(45);
  const [dailyVocabTarget, setDailyVocabTarget] = useState(20);
  const [accentPreference, setAccentPreference] = useState<AccentPreference>('en-IN');
  const [explanationLanguage, setExplanationLanguage] = useState<ExplanationLanguage>('ta-en');
  const [speechRate, setSpeechRate] = useState(0.95);
  const [savedMsg, setSavedMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const prefsQuery = useQuery({
    queryKey: ['user-prefs'],
    queryFn: () =>
      apiRequest<{
        dailyMinutes: number;
        dailyVocabTarget: number;
        accentPreference: AccentPreference;
        explanationLanguage: ExplanationLanguage;
        speechRate: number;
      }>('/users/preferences'),
  });

  useEffect(() => {
    if (prefsQuery.data) {
      setDailyMinutes(prefsQuery.data.dailyMinutes);
      setDailyVocabTarget(prefsQuery.data.dailyVocabTarget);
      setAccentPreference(prefsQuery.data.accentPreference);
      setExplanationLanguage(prefsQuery.data.explanationLanguage);
      setSpeechRate(prefsQuery.data.speechRate);
    }
  }, [prefsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest('/users/preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          dailyMinutes,
          dailyVocabTarget,
          accentPreference,
          explanationLanguage,
          speechRate,
          theme,
        }),
      }),
    onSuccess: () => {
      setSavedMsg('Preferences saved successfully.');
      fetchMe();
      setTimeout(() => setSavedMsg(''), 3000);
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiRequest('/users/me', { method: 'DELETE' }),
    onSuccess: async () => {
      await logout();
      router.push('/');
    },
  });

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings &amp; Accessibility</h1>
          <p className="text-sm text-slate-500">Customize your daily goals, voice accent, theme, and privacy.</p>
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-4 w-4" /> {savedMsg}
          </div>
        )}

        <div className="card-surface rounded-2xl p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-1.5">Daily study target (minutes)</label>
              <select className="input-field" value={dailyMinutes} onChange={(e) => setDailyMinutes(Number(e.target.value))}>
                {[15, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>{m} minutes</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Daily new words</label>
              <select className="input-field" value={dailyVocabTarget} onChange={(e) => setDailyVocabTarget(Number(e.target.value))}>
                {[10, 20, 30, 50].map((w) => (
                  <option key={w} value={w}>{w} words</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Preferred accent</label>
              <select className="input-field" value={accentPreference} onChange={(e) => setAccentPreference(e.target.value as AccentPreference)}>
                <option value="en-IN">Indian English (en-IN)</option>
                <option value="en-GB">British English (en-GB)</option>
                <option value="en-US">American English (en-US)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Explanation language</label>
              <select className="input-field" value={explanationLanguage} onChange={(e) => setExplanationLanguage(e.target.value as ExplanationLanguage)}>
                <option value="ta-en">Tamil + Simple English</option>
                <option value="ta">Simple Tamil</option>
                <option value="en">Simple English</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Theme mode</label>
              <select className="input-field" value={theme} onChange={(e) => setTheme(e.target.value as ThemeMode)}>
                <option value="system">System default</option>
                <option value="light">Light mode</option>
                <option value="dark">Dark mode</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Speech rate ({speechRate.toFixed(2)}x)</label>
              <input
                type="range"
                min={0.6}
                max={1.3}
                step={0.05}
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="w-full accent-indigo-600 mt-2"
              />
            </div>
          </div>

          <button disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()} className="btn-primary">
            {saveMutation.isPending ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 space-y-3 dark:border-rose-900 dark:bg-rose-950/30">
          <h2 className="font-bold text-rose-700 dark:text-rose-300">Danger Zone — Delete Account</h2>
          <p className="text-xs text-rose-600 dark:text-rose-400">
            Permanently deletes your profile, vocabulary history, quiz attempts, wordbook, and AI tutor chats.
          </p>
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:bg-slate-900">
              <Trash2 className="h-3.5 w-3.5" /> Delete My Account
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={() => deleteAccountMutation.mutate()} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700">
                Confirm Permanent Deletion
              </button>
              <button onClick={() => setConfirmDelete(false)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
