# AGENTS.md — Negu English Engineering Guidelines

## Mission
Build **Negu English** (*Learn English. Speak Confidently.*), an open-source English learning platform tailored for Tamil-speaking learners.

## Architecture
- PNPM workspace + Turborepo modular monolith.
- Frontend: `apps/web` (Next.js 15 App Router, React 19, TypeScript strict, Tailwind CSS v4, TanStack Query, Zustand, React Hook Form, Zod, Recharts).
- Backend: `apps/api` (NestJS 11, REST `/api/v1`, Swagger `/api/docs`, Prisma 6, PostgreSQL 16, Argon2, JWT + rotating HTTP-only refresh cookies, Helmet, Throttler).
- Shared packages: `packages/database`, `packages/shared-types`, `packages/validation`, `packages/learning-engine`, `packages/ai-engine`, `packages/curriculum`, `packages/ui`, `packages/config`.

## Non-Negotiable Rules
1. Never require paid AI APIs or subscriptions; core features MUST work with `AI_PROVIDER=fallback`.
2. Never mark a vocabulary word as `MASTERED` after a single correct answer.
3. Never penalize Tamil or Indian English accents; distinguish transcript word match from phoneme pronunciation.
4. Never fabricate vocabulary counts, progress stats, or test results.
5. Never log passwords, JWTs, refresh tokens, or private user conversations.
6. All dashboard/progress numbers MUST come from PostgreSQL.
7. Run `pnpm typecheck`, `pnpm test`, and `pnpm build` before finalizing changes.
