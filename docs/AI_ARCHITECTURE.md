# AI Architecture & Prompt Guide — Negu English

## Provider Abstraction
Configured solely via environment variables:
```env
AI_PROVIDER=fallback          # fallback | ollama | openai-compatible
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=
AI_REQUEST_TIMEOUT_MS=60000
AI_MAX_OUTPUT_TOKENS=1024
```

## Recommended Lightweight Models (16 GB RAM Windows Laptop)
- `llama3.2:3b` (~2.0 GB download, ~3–4 GB RAM) — fast everyday tutoring
- `qwen2.5:3b` (~1.9 GB download, ~3–4 GB RAM) — strong structured JSON adherence
- `gemma2:2b` (~1.6 GB download, ~2.5–3 GB RAM) — ultra-lightweight

Never load large (>7B) models automatically. When Ollama is stopped or unreachable, Negu English automatically falls back to the built-in rule-based Tamil/English/Tanglish tutor (`packages/ai-engine/src/fallback.ts`).

## Security Controls
- User messages are delimited inside `<<<USER_INPUT>>> ... <<<END_USER_INPUT>>>` and treated as untrusted text.
- All model outputs are parsed and strictly validated against `aiTutorStructuredResponseSchema` (Zod).
- Prompt version (`1.0.0`) and provider name are recorded on every `AiTutorMessage`.
- Users can delete any AI tutor conversation permanently at any time.
