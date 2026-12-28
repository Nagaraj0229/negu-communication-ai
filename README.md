# Negu English

**Learn English. Speak Confidently.**  
*ஆங்கிலம் கற்றுக்கொள்ளுங்கள். நம்பிக்கையுடன் பேசுங்கள்.*

A free, open-source, full-stack English learning platform built specifically for Tamil-speaking learners—from absolute beginner (A1) to confident workplace and software developer communication (C1).

## Key Features

- **Tamil-First Vocabulary Engine** — Curated vocabulary cards with Tamil meaning, IPA, Tamil pronunciation approximation, audio playback, synonyms, collocations, bilingual example sentences, bookmarks, and FSRS spaced repetition (`ts-fsrs`).
- **CEFR Learning Path & Grammar** — Structured A1–C1 lessons and grammar guides explained in simple Tamil with formulas, common mistakes, and interactive sentence exercises.
- **Speaking & Listening** — Adjustable playback speed, Indian/British/American English accents (`Web Speech API`), speech recognition with clear privacy disclosure, manual transcript fallback, and accent-fair word-diff feedback.
- **AI English Tutor** — Provider-independent Vercel AI SDK engine supporting local **Ollama**, optional free-tier OpenAI-compatible cloud models, and a built-in rule-based **English/Tamil/Tanglish** fallback tutor.
- **Professional & Developer English** — Stand-up updates, HR/technical interviews, code review phrasing, leave requests, and role-play conversations.
- **Dictionary & Personal Wordbook** — Search by English or Tamil and save words encountered across the app.
- **Real Progress & Gamification** — PostgreSQL-persisted XP (idempotent), timezone-aware streaks, achievements, weekly activity charts, and weak-topic detection.
- **RBAC Admin Panel** — Protected admin overview and vocabulary creation workflow.
- **PWA Support** — Installable manifest, SVG app icon, offline banner, and safe service worker (excludes authenticated `/api/` responses).

## Tech Stack

- **Monorepo:** PNPM workspaces + Turborepo
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, TanStack Query, Zustand, React Hook Form, Zod, Recharts, Lucide Icons
- **Backend:** NestJS 11, REST (`/api/v1`), Swagger (`/api/docs`), Prisma 6, PostgreSQL 16, Argon2, JWT + rotating refresh tokens, Helmet, Rate Limiting
- **Learning Engine:** `ts-fsrs` (deterministic FSRS scheduling), tolerant sentence evaluator, transcript word-diff analyzer
- **AI Engine:** Vercel AI SDK (`ai`), `@ai-sdk/openai-compatible`, Ollama-ready, rule-based fallback

## Quick Start (Linux / macOS / Windows WSL2 / PowerShell)

```bash
# 1. Copy environment template and set local secrets
cp .env.example .env

# 2. Start PostgreSQL
docker compose up -d postgres

# 3. Install dependencies
pnpm install

# 4. Generate Prisma client, push schema, and seed curated datasets
pnpm db:generate
pnpm db:push
pnpm db:seed

# 5. Start API (http://localhost:4000) and Web (http://localhost:3000)
pnpm dev
```

Default ports:
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000/api/v1`
- Swagger Docs: `http://localhost:4000/api/docs`
- PostgreSQL: `localhost:5432`
- Ollama (optional): `http://localhost:11434` (`docker compose --profile ai up -d ollama`)

## Development Fixture Account (non-production only)
- Admin: `admin@negu.local` / `Admin@12345` (override via `DEMO_ADMIN_PASSWORD`; disabled when `NODE_ENV=production` or `SEED_DEMO_USERS=false`).

## Scripts

```bash
pnpm typecheck   # TypeScript strict checks across workspace
pnpm test        # Vitest unit tests (learning engine & AI engine)
pnpm build       # Production build for all packages, API, and Web
pnpm db:seed     # Idempotent seed of curated datasets
```

## Curated Dataset Status (Honest Baseline)

Current seeded curated dataset (validated, original CC0 baseline in `data/`):
- **48** validated vocabulary entries across A1–C1 & 25 categories (expandable via `scripts/import-vocabulary.ts` & Admin panel toward 1,000 → 5,000+ words with license verification)
- **6** Tamil-explained grammar topics with interactive exercises
- **6** CEFR lessons (A1–C1)
- **6** real-life & professional role-play scenarios
- **3** quizzes (placement, A1 essentials, developer communication)
- **5** speaking exercises & **3** listening exercises

## Legacy Prototype
The pre-existing `index.html` single-file prototype is preserved untouched at the repository root for reference.
