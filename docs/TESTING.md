# Testing Strategy — Negu English

- **Unit Tests (Vitest):**
  - `packages/learning-engine/src/index.spec.ts`: FSRS scheduling (no single-answer mastery), relearning on AGAIN, tolerant sentence grading, speech transcript diff + accent-fairness note, daily plan allocation, timezone-aware streaks, XP idempotency keys.
  - `packages/ai-engine/src/index.spec.ts`: Rule-based Tamil/English/Tanglish fallback corrections, developer stand-up upgrade, Zod schema compliance, provider availability.
- **Type Safety:** `pnpm typecheck` runs strict TypeScript checks across every package and app.
- **Production Builds:** `pnpm build` compiles every package, NestJS API, and Next.js 15 App Router frontend.
- **Live Integration Verification:** PostgreSQL schema push + idempotent seed + API smoke test (`/health/live`, `/health/ready`, register, onboarding, daily vocab, review, AI tutor, quiz, dashboard).
