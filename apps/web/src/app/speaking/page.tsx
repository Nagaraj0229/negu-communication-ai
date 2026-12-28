'use client';

import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, Mic, Square, Volume2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { isSpeechRecognitionSupported, speakEnglish } from '@/lib/speech';
import { cn } from '@negu/ui';

interface SpeakingExercise {
  id: string;
  slug: string;
  category: string;
  level: string;
  title: string;
  titleTamil: string;
  targetSentence: string;
  tamilMeaning: string;
  tipEnglish: string;
  tipTamil: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export default function SpeakingPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rate, setRate] = useState(0.9);
  const [accent, setAccent] = useState('en-IN');
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [recError, setRecError] = useState('');
  const [durationMs, setDurationMs] = useState(0);
  const startTimeRef = useRef<number>(0);
  const recogRef = useRef<SpeechRecognitionInstance | null>(null);
  const [feedback, setFeedback] = useState<{
    comparison: { transcriptAccuracy: number; matchedWords: string[]; missingWords: string[]; extraWords: string[]; note: string };
    feedbackEnglish: string;
    feedbackTamil: string;
  } | null>(null);

  const exercisesQuery = useQuery({
    queryKey: ['speaking-exercises'],
    queryFn: () => apiRequest<SpeakingExercise[]>('/speaking/exercises'),
  });

  const historyQuery = useQuery({
    queryKey: ['speaking-attempts'],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          spokenTranscript: string;
          transcriptAccuracy: number;
          createdAt: string;
          exercise: { title: string };
        }>
      >('/speaking/attempts'),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: { exerciseId: string; spokenTranscript: string; recordingDurationMs: number }) =>
      apiRequest<{
        comparison: { transcriptAccuracy: number; matchedWords: string[]; missingWords: string[]; extraWords: string[]; note: string };
        feedbackEnglish: string;
        feedbackTamil: string;
      }>('/speaking/attempts', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: (res) => {
      setFeedback(res);
      qc.invalidateQueries({ queryKey: ['speaking-attempts'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const active =
    exercisesQuery.data?.find((e) => e.id === selectedId) ?? exercisesQuery.data?.[0] ?? null;

  const startRecognition = () => {
    setRecError('');
    if (!isSpeechRecognitionSupported()) {
      setRecError('Browser speech recognition is not available here. You can type what you said below.');
      return;
    }
    const Ctor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      }
    ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).webkitSpeechRecognition;

    if (!Ctor) return;
    const recog = new Ctor();
    recog.lang = accent;
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    recog.onresult = (ev) => {
      const text = ev.results[0]?.[0]?.transcript ?? '';
      setTranscript(text);
    };
    recog.onerror = (ev) => {
      setRecError(`Microphone/speech error: ${ev.error}. You can still type your transcript manually.`);
      setListening(false);
    };
    recog.onend = () => {
      setDurationMs(Date.now() - startTimeRef.current);
      setListening(false);
    };
    recogRef.current = recog;
    startTimeRef.current = Date.now();
    setListening(true);
    recog.start();
  };

  const stopRecognition = () => {
    recogRef.current?.stop();
    setListening(false);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Speaking Practice</h1>
          <p className="tamil text-sm text-slate-500">
            நம்பிக்கையுடன் சத்தமாகப் பேசிப் பயிற்சி செய்யுங்கள். இந்திய/தமிழ் உச்சரிப்புக்கு எந்தத் தண்டனையும் இல்லை.
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Privacy &amp; Accuracy Note:</strong> Browser speech recognition may use your browser vendor&apos;s speech service. Audio recordings are <strong>not</strong> stored permanently by default. Transcript accuracy measures word recognition match only — never phoneme-level pronunciation.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {exercisesQuery.data?.map((ex) => (
              <button
                key={ex.id}
                onClick={() => {
                  setSelectedId(ex.id);
                  setTranscript('');
                  setFeedback(null);
                }}
                className={cn(
                  'w-full rounded-xl border p-3.5 text-left transition',
                  active?.id === ex.id
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                    : 'border-[var(--border)] bg-[var(--surface)]',
                )}
              >
                <div className="text-xs font-semibold uppercase text-indigo-600">{ex.category} · {ex.level}</div>
                <div className="font-semibold text-sm mt-0.5">{ex.title}</div>
                <div className="tamil text-xs text-slate-500">{ex.titleTamil}</div>
              </button>
            ))}
          </div>

          <div className="space-y-5 lg:col-span-8">
            {active && (
              <div className="card-surface rounded-2xl p-6 space-y-5">
                <div>
                  <h2 className="text-xl font-bold">{active.title}</h2>
                  <p className="mt-3 text-xl font-semibold text-slate-900 dark:text-white leading-relaxed">
                    &ldquo;{active.targetSentence}&rdquo;
                  </p>
                  <p className="tamil mt-1.5 text-sm text-slate-500">{active.tamilMeaning}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button onClick={() => speakEnglish(active.targetSentence, { accent, rate })} className="btn-secondary">
                    <Volume2 className="h-4 w-4" /> Listen to Model
                  </button>
                  <select className="input-field w-36 py-2" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
                    <option value={0.7}>0.7x Slow</option>
                    <option value={0.9}>0.9x Calm</option>
                    <option value={1}>1.0x Normal</option>
                    <option value={1.15}>1.15x Fast</option>
                  </select>
                  <select className="input-field w-36 py-2" value={accent} onChange={(e) => setAccent(e.target.value)}>
                    <option value="en-IN">en-IN (India)</option>
                    <option value="en-GB">en-GB (UK)</option>
                    <option value="en-US">en-US (US)</option>
                  </select>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  <strong>Tip:</strong> {active.tipEnglish} <span className="tamil block mt-1">{active.tipTamil}</span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    {!listening ? (
                      <button onClick={startRecognition} className="btn-primary bg-emerald-600 hover:bg-emerald-700">
                        <Mic className="h-4 w-4" /> Start Speaking
                      </button>
                    ) : (
                      <button onClick={stopRecognition} className="btn-primary bg-rose-600 hover:bg-rose-700">
                        <Square className="h-4 w-4" /> Stop Listening
                      </button>
                    )}
                    {listening && <span className="text-xs font-semibold text-emerald-600 animate-pulse">Listening...</span>}
                  </div>

                  {recError && <p className="text-xs text-amber-600">{recError}</p>}

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Spoken Transcript (edit or type manually if mic unavailable)
                    </label>
                    <textarea
                      rows={2}
                      className="input-field"
                      placeholder="Your spoken words will appear here..."
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                    />
                  </div>

                  <button
                    disabled={!transcript.trim() || submitMutation.isPending}
                    onClick={() =>
                      submitMutation.mutate({
                        exerciseId: active.id,
                        spokenTranscript: transcript,
                        recordingDurationMs: durationMs,
                      })
                    }
                    className="btn-primary"
                  >
                    Compare &amp; Save Attempt (+15 XP)
                  </button>
                </div>

                {feedback && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2.5 dark:border-emerald-900 dark:bg-emerald-950/40">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">Transcript Word Match</span>
                      <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                        {feedback.comparison.transcriptAccuracy}%
                      </span>
                    </div>
                    <p className="text-sm">{feedback.feedbackEnglish}</p>
                    <p className="tamil text-xs text-slate-600 dark:text-slate-300">{feedback.feedbackTamil}</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {feedback.comparison.missingWords.length > 0 && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">
                          Missing: {feedback.comparison.missingWords.join(', ')}
                        </span>
                      )}
                      {feedback.comparison.extraWords.length > 0 && (
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-700">
                          Extra: {feedback.comparison.extraWords.join(', ')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">{feedback.comparison.note}</p>
                  </div>
                )}
              </div>
            )}

            <div className="card-surface rounded-2xl p-5 space-y-3">
              <h3 className="font-bold">Recent Speaking History</h3>
              {historyQuery.data?.length === 0 ? (
                <p className="text-xs text-slate-500">No speaking attempts saved yet.</p>
              ) : (
                <div className="space-y-2">
                  {historyQuery.data?.slice(0, 5).map((h) => (
                    <div key={h.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3 text-xs">
                      <div>
                        <div className="font-semibold">{h.exercise.title}</div>
                        <div className="text-slate-500 truncate max-w-md">{h.spokenTranscript}</div>
                      </div>
                      <span className="font-bold text-indigo-600">{h.transcriptAccuracy}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
