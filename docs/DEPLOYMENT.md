# Deployment & Local Development Guide

## Windows 10/11 (PowerShell) / WSL2 / Docker Desktop
```powershell
Copy-Item .env.example .env
# Edit .env and generate strong random secrets
docker compose up -d postgres
pnpm install
pnpm db:generate
pnpm db:push
pnpm db:seed
pnpm dev
```

## Optional Services
- Mailpit dev SMTP UI (`http://localhost:8025`): `docker compose --profile tools up -d mailpit`
- Ollama local LLM (`http://localhost:11434`): `docker compose --profile ai up -d ollama`

## Production Checklist
1. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, and strong 64-hex random secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `COOKIE_SECRET`.
2. Set `SEED_DEMO_USERS=false` so fixture accounts are never created.
3. Run `pnpm db:migrate:deploy` against managed PostgreSQL.
4. Restrict `CORS_ORIGINS` strictly to your production web domain.
5. Build with `pnpm build` and start API (`apps/api/dist/main.js`) + Web (`next start`).
