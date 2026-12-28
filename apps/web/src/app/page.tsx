import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Briefcase,
  CheckCircle2,
  Mic,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Tamil-First Vocabulary Engine',
    desc: 'Learn new words every session with Tamil meanings, IPA, Tamil pronunciation hints, and real example sentences.',
  },
  {
    icon: RefreshCw,
    title: 'FSRS Spaced Repetition',
    desc: 'Smart daily revision queues schedule every word at the right moment—one correct answer never falsely marks it mastered.',
  },
  {
    icon: Mic,
    title: 'Confident Speaking Practice',
    desc: 'Listen at adjustable speeds, practice aloud, and see word-by-word transcript feedback without accent penalties.',
  },
  {
    icon: Bot,
    title: 'AI Tutor + Offline Fallback',
    desc: 'Supports English, Tamil, and Tanglish using local Ollama AI or our built-in rule-based grammar tutor.',
  },
  {
    icon: Briefcase,
    title: 'Developer & Office English',
    desc: 'Stand-ups, HR interviews, technical architecture explanations, leave requests, and clear email communication.',
  },
  {
    icon: Sparkles,
    title: '100% Free & Open Source',
    desc: 'No mandatory paid APIs, no ads, no energy limits, and full progress persistence in PostgreSQL.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white shadow-sm">
              N
            </div>
            <span className="text-lg font-bold tracking-tight">Negu English</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-secondary py-2 px-4">
              Sign in
            </Link>
            <Link href="/register" className="btn-primary py-2 px-4">
              Start Learning
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
              Built for Tamil-speaking learners · A1 to C1
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
              Learn English.{' '}
              <span className="text-indigo-600 dark:text-indigo-400">Speak Confidently.</span>
            </h1>
            <p className="tamil text-lg text-slate-600 dark:text-slate-300">
              ஆங்கிலம் கற்றுக்கொள்ளுங்கள். நம்பிக்கையுடன் பேசுங்கள்.
            </p>
            <p className="max-w-xl text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Master practical English from absolute beginner to workplace fluency with simple Tamil
              explanations, spaced-repetition flashcards, speaking practice, and an optional local AI tutor.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/register" className="btn-primary px-6 py-3 text-base">
                Create Free Account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="btn-secondary px-6 py-3 text-base">
                Continue Learning
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> No paid subscriptions</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Tamil &amp; Tanglish support</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Works without AI</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-surface rounded-2xl p-6 shadow-lg space-y-5">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Sample Flashcard · A1
                </span>
                <span className="text-xs font-medium text-slate-400">verb</span>
              </div>
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Improve</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">/ɪmˈpruːv/ · இம்ப்ரூவ்</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60 space-y-2">
                <div className="tamil text-lg font-bold text-indigo-700 dark:text-indigo-300">
                  மேம்படுத்துதல்
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">To make something better.</p>
              </div>
              <div className="space-y-1.5 border-l-2 border-indigo-500 pl-3.5">
                <p className="text-sm font-medium">I want to improve my English.</p>
                <p className="tamil text-xs text-slate-500 dark:text-slate-400">
                  நான் என்னுடைய ஆங்கிலத்தை மேம்படுத்த விரும்புகிறேன்.
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2 pt-1 text-center text-xs font-semibold">
                <div className="rounded-lg bg-rose-50 py-2 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">Again</div>
                <div className="rounded-lg bg-amber-50 py-2 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">Hard</div>
                <div className="rounded-lg bg-indigo-50 py-2 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">Good</div>
                <div className="rounded-lg bg-emerald-50 py-2 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">Easy</div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--border)] bg-[var(--surface)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Everything you need to speak English clearly
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Structured from day one for Tamil-speaking beginners, students, and software professionals.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5">
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold">{f.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] py-8 text-center text-xs text-slate-500">
        Negu English — Learn English. Speak Confidently. Open-source educational platform.
      </footer>
    </div>
  );
}
