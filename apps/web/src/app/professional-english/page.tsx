'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Briefcase, Code2, Volume2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiRequest } from '@/lib/api';
import { speakEnglish } from '@/lib/speech';

const PROFESSIONAL_REWRITES = [
  {
    before: 'Today I completed API and testing pending.',
    after: 'I completed the API development today, and testing is still pending.',
    tamil: 'அலுவலகப் பேச்சில் "the API" மற்றும் "is still pending" என்று முழு வாக்கியமாகக் கூறவும்.',
    context: 'Daily Stand-up',
  },
  {
    before: 'I am having a doubt in this requirement.',
    after: 'I have a quick question about this requirement. Could you clarify it?',
    tamil: 'சர்வதேசக் கூட்டங்களில் "doubt" என்பதை விட "question / clarify" மிகவும் தெளிவாக இருக்கும்.',
    context: 'Sprint Planning',
  },
  {
    before: 'Give me two days leave.',
    after: 'I would like to request leave on Thursday and Friday. My tasks will be handed over by Wednesday.',
    tamil: 'மரியாதையான கோரிக்கைக்கு "I would like to request..." பயன்படுத்தவும்.',
    context: 'Manager Email',
  },
  {
    before: 'Your code is wrong, change this.',
    after: 'Could we consider indexing this column to avoid a performance bottleneck?',
    tamil: 'Code review-இல் நபரை அல்ல, தீர்வைப் பற்றி மரியாதையாகக் கூறுங்கள்.',
    context: 'Code Review',
  },
];

export default function ProfessionalEnglishPage() {
  const scenariosQuery = useQuery({
    queryKey: ['pro-scenarios'],
    queryFn: () =>
      apiRequest<
        Array<{ id: string; title: string; titleTamil: string; situation: string; level: string; category: string }>
      >('/conversations/scenarios?professional=true'),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Briefcase className="h-6 w-6 text-indigo-600" /> Professional &amp; Developer English
            </h1>
            <p className="tamil text-sm text-slate-500">
              மென்பொருள் பொறியாளர்கள் மற்றும் அலுவலகப் பணியாளர்களுக்கான நடைமுறை ஆங்கிலப் பயிற்சி.
            </p>
          </div>
          <Link href="/ai-tutor" className="btn-primary text-xs">
            Practice Stand-up with AI Tutor <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Code2 className="h-5 w-5 text-emerald-600" /> Before &amp; After Workplace Upgrades
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {PROFESSIONAL_REWRITES.map((item, i) => (
              <div key={i} className="card-surface rounded-2xl p-5 space-y-3">
                <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {item.context}
                </span>
                <div className="text-xs text-rose-600 line-through">{item.before}</div>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{item.after}</div>
                  <button onClick={() => speakEnglish(item.after)} className="shrink-0 rounded p-1 text-slate-400 hover:text-indigo-600">
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="tamil text-xs text-slate-500">{item.tamil}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold">Workplace &amp; Interview Role-Play Scenarios</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scenariosQuery.data?.map((s) => (
              <div key={s.id} className="card-surface rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase text-indigo-600">{s.category} · {s.level}</div>
                  <h3 className="font-bold">{s.title}</h3>
                  <div className="tamil text-xs text-slate-500">{s.titleTamil}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">{s.situation}</p>
                </div>
                <Link href="/conversations" className="btn-secondary text-xs py-2">
                  Start Role-Play <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
