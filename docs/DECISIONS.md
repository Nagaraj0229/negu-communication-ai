# Architectural Decisions

## ADR-001: Modular Monolith Architecture
Start with a single NestJS API (`apps/api`) and a single Next.js frontend (`apps/web`) inside a PNPM + Turborepo workspace. Avoid microservices, Redis, or Kubernetes until real traffic justifies extra operational cost.

## ADR-002: Mutually Compatible Stable Stack Pins
Pinned `prisma@6.19.3`, `zod@3.25.76`, `next@15.5.31`, `@nestjs/core@11.2.15`, `ts-fsrs@5.4.2`, and `ai@4.3.19` for reliable interoperability with NestJS CommonJS compilation and React 19.

## ADR-003: Legacy `index.html` Preserved
The existing standalone HTML prototype at the repository root (`index.html`) was kept intact rather than deleted, while the full-stack platform was built cleanly under `apps/` and `packages/`.

## ADR-004: Honest Curated Dataset Counts
Rather than fabricating thousands of low-quality or unverified entries, the initial seed ships 48 thoroughly authored, bilingual English-Tamil entries with verified CC0 original attribution, plus a validated importer (`scripts/import-vocabulary.ts`) and Admin workflow for expansion toward 1,000–5,000+ words.

## ADR-005: Deterministic FSRS Scheduling
`ts-fsrs` is initialized with `enable_fuzz: false` so unit tests and review schedules are deterministic and reproducible. A single correct answer never promotes a word to `MASTERED`.
