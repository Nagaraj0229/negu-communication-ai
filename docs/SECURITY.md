# Security & Privacy — Negu English

- **Password hashing:** Argon2id (`argon2`).
- **Authentication:** Short-lived JWT access tokens (15m) + rotating opaque refresh tokens (7d) stored strictly as SHA-256 hashes in PostgreSQL.
- **Reuse detection:** Presenting a revoked refresh token immediately revokes the entire `UserSession`.
- **Cookies:** `HttpOnly`, `SameSite=Lax`, configurable `Secure` flag in production.
- **Authorization:** Global `JwtAuthGuard` (opt-in `@Public()`) and `RolesGuard` (`@Roles('ADMIN')`).
- **Validation:** Strict Zod schema validation via `ZodValidationPipe` on every write endpoint.
- **HTTP Hardening:** Helmet security headers, strict CORS allowlist, rate limiting via `@nestjs/throttler`.
- **Privacy:** Voice recordings are NOT permanently stored on the server. Browser speech recognition disclosure is shown prominently. Account deletion cascades across all personal records and AI conversations.
- **Logging:** Global exception filter never leaks stack traces, passwords, tokens, or raw prompts to clients.
