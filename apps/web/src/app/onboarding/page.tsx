'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Sparkles } from 'lucide-react';
import type { AccentPreference, CefrLevel, ExplanationLanguage, LearningGoal } from '@negu/shared-types';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@negu/ui';

const LEVELS: Array<{ value: CefrLevel; label: string; ta: string }> = [
  { value: 'ABSOLUTE_BEGINNER', label: 'Absolute Beginner', ta: 'முழு ஆரம்ப நிலை' },
  { value: 'A1', label: 'A1 – Beginner', ta: 'ஆரம்ப நிலை' },
  { value: 'A2', label: 'A2 – Elementary', ta: 'அடிப்படை நிலை' },
  { value: 'B1', label: 'B1 – Intermediate', ta: 'இடைநிலை' },
  { value: 'B2', label: 'B2 – Upper Intermediate', ta: 'மேல் இடைநிலை' },
  { value: 'C1', label: 'C1 – Advanced', ta: 'உயர் நிலை' },
];

const GOALS: Array<{ value: LearningGoal; label: string }> = [
  { value: 'SPEAKING_CONFIDENTLY', label: 'Speaking confidently' },
  { value: 'DAILY_CONVERSATIONS', label: 'Daily conversations' },
  { value: 'OFFICE_COMMUNICATION', label: 'Office communication' },
  { value: 'DEVELOPER_INTERVIEWS', label: 'Software developer interviews' },
  { value: 'GRAMMAR_IMPROVEMENT', label: 'Grammar improvement' },
  { value: 'VOCABULARY_IMPROVEMENT', label: 'Vocabulary improvement' },
  { value: 'PROFESSIONAL_WRITING', label: 'Professional writing' },
  { value: 'TRAVEL_COMMUNICATION', label: 'Travel communication' },
];

const TOPICS = [
  'daily-life',
  'office',
  'software-development',
  'interviews',
  'communication',
  'travel',
  'shopping',
  'family',
  'emotions',
  'personal-development',
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, initialized, fetchMe } = useAuthStore();
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [nativeLanguage, setNativeLanguage] = useState('Tamil');
  const [currentLevel, setCurrentLevel] = useState<CefrLevel>('A1');
  const [primaryGoal, setPrimaryGoal] = useState<LearningGoal>('SPEAKING_CONFIDENTLY');
  const [dailyMinutes, setDailyMinutes] = useState(45);
  const [dailyVocabTarget, setDailyVocabTarget] = useState(20);
  const [accentPreference, setAccentPreference] = useState<AccentPreference>('en-IN');
  const [explanationLanguage, setExplanationLanguage] = useState<ExplanationLanguage>('ta-en');
  const [preferredTopics, setPreferredTopics] = useState<string[]>(['daily-life', 'office', 'communication']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!initialized) fetchMe();
  }, [initialized, fetchMe]);

  useEffect(() => {
    if (user?.fullName && !fullName) setFullName(user.fullName);
  }, [user, fullName]);

  const toggleTopic = (t: string) => {
    setPreferredTopics((prev) =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter((x) => x !== t) : prev) : [...prev, t],
    );
  };

  const handleFinish = async (skipPlacement = true) => {
    setSubmitting(true);
    setError('');
    try {
      await apiRequest('/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim() || user?.fullName || 'Learner',
          nativeLanguage,
          currentLevel,
          primaryGoal,
          dailyMinutes,
          dailyVocabTarget,
          accentPreference,
          explanationLanguage,
          preferredTopics,
          skipPlacementTest: skipPlacement,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
        }),
      });
      await fetchMe();
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save onboarding preferences');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" /> Step {step} of 3
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Personalize your English plan</h1>
          <p className="tamil text-sm text-slate-500 dark:text-slate-400">
            உங்கள் நிலை மற்றும் இலக்கிற்கு ஏற்ற தினசரி கற்றல் திட்டத்தை உருவாக்கலாம்.
          </p>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        <div className="card-surface rounded-2xl p-6 shadow-sm space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Full name</label>
                  <input className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Native language</label>
                  <input className="input-field" value={nativeLanguage} onChange={(e) => setNativeLanguage(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Current English level</label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {LEVELS.map((l) => (
                    <button
                      type="button"
                      key={l.value}
                      onClick={() => setCurrentLevel(l.value)}
                      className={cn(
                        'rounded-xl border p-3.5 text-left transition',
                        currentLevel === l.value
                          ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50'
                          : 'border-[var(--border)] hover:border-slate-300',
                      )}
                    >
                      <div className="text-sm font-semibold">{l.label}</div>
                      <div className="tamil text-xs text-slate-500">{l.ta}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-2">Primary learning goal</label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {GOALS.map((g) => (
                    <button
                      type="button"
                      key={g.value}
                      onClick={() => setPrimaryGoal(g.value)}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium text-left transition',
                        primaryGoal === g.value
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                          : 'border-[var(--border)]',
                      )}
                    >
                      <span>{g.label}</span>
                      {primaryGoal === g.value && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-2">Daily duration</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[15, 30, 45, 60].map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setDailyMinutes(m)}
                        className={cn(
                          'rounded-xl border py-2 text-sm font-semibold',
                          dailyMinutes === m ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-[var(--border)]',
                        )}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Daily new words</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 20, 30, 50].map((w) => (
                      <button
                        type="button"
                        key={w}
                        onClick={() => setDailyVocabTarget(w)}
                        className={cn(
                          'rounded-xl border py-2 text-sm font-semibold',
                          dailyVocabTarget === w ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-[var(--border)]',
                        )}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Preferred English accent</label>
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
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Preferred topics</label>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((t) => {
                    const active = preferredTopics.includes(t);
                    return (
                      <button
                        type="button"
                        key={t}
                        onClick={() => toggleTopic(t)}
                        className={cn(
                          'rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition',
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-[var(--border)] text-slate-600 dark:text-slate-300',
                        )}
                      >
                        {t.replace(/-/g, ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
            {step > 1 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary">
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button type="button" onClick={() => setStep(step + 1)} className="btn-primary">
                Next Step
              </button>
            ) : (
              <button type="button" disabled={submitting} onClick={() => handleFinish(true)} className="btn-primary">
                {submitting ? 'Generating Plan...' : 'Build My Learning Plan'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
