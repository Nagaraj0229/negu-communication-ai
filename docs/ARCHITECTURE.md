# System Architecture — Negu English

```mermaid
flowchart LR
  User["Browser / PWA (Desktop, Tablet, Mobile)"] --> Web["apps/web (Next.js 15 App Router)"]
  Web -->|"REST + HTTP-only cookies (/api/v1)"| Api["apps/api (NestJS 11 Modular Monolith)"]
  Api --> DB[("PostgreSQL 16 (Prisma 6)")]
  Api --> LE["packages/learning-engine (ts-fsrs)"]
  Api --> AI["packages/ai-engine (Vercel AI SDK)"]
  AI -->|"Optional"| Ollama["Ollama Local LLM (:11434)"]
  AI -->|"Optional"| Cloud["Free-Tier OpenAI-Compatible API"]
  AI -->|"Default / Offline"| Fallback["Rule-Based Tamil/English/Tanglish Tutor"]
```

## Workspace Packages
- `@negu/shared-types`: Shared DTO interfaces and domain enums.
- `@negu/validation`: Zod schemas for API requests, forms, AI responses, and env config.
- `@negu/curriculum`: CEFR metadata and default vocabulary category definitions.
- `@negu/database`: Prisma schema, client singleton, and idempotent seed script.
- `@negu/learning-engine`: Deterministic FSRS scheduling, sentence grading, transcript diffing, daily plans, and timezone streaks.
- `@negu/ai-engine`: Provider-independent AI tutor with Ollama, OpenAI-compatible cloud, and rule-based fallback.
- `@negu/ui`: Shared `cn` helper, brand constants, and XP rules.
- `@negu/config`: Shared TypeScript configs.
