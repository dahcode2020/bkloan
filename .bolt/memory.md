# Project memory

## Product

- HelvetiaFlow / Filiale Financière Helvetia, French financing site and private client/admin management portal.
- Next.js, React, TypeScript, Node 22; Webpack dev/build, `npm run dev:bolt` for preview.
- Public `/demande` and PDF exports stay browser-local, without silent data collection or database submission.
- Preserve the current light visual design and existing business rules.

## Database setup

- Selected target: new Bolt Database installation. Remote provisioning has NOT been performed by the local installation kit.
- Start with `docs/bolt-database.md` and `npm run db:prepare:bolt`.
- Canonical ADMIN migration: `supabase/migrations/202611300001_group_finance.sql`.
- Canonical CLIENT migrations: `supabase/client-migrations/` 002 through 012. Runtime RPC version remains 9.
- The code requires distinct ADMIN and CLIENT identity projects, compatible PostgreSQL/RPC and Auth/PKCE/invitation/TOTP APIs. Confirm actual Bolt capabilities before execution; a SQL database alone is insufficient.
- Generated SQL, verification files and SHA-256 manifest: `.cache/bolt-database/` (ignored, regenerated from canonical sources).
- Fresh install only, atomic transaction per target, refuses replay/existing application schemas. No fake Auth objects, demo users, opening funds, public storage or automatic financial activation.
- First owner requires an explicitly verified ADMIN UUID in CLIENT staff, via the private provisioning procedure. Never grant privileges from client metadata or an email-only match.
- Official administrator: contact@helvetiaflow.com, provision/confirm privately with MFA; no automatic identity or password creation. Public administrator demo routes/profiles and links are removed (404); only real authenticated/authorized admin access remains. The client-only demo is unchanged.
- `.env.example` lists BOLT_* aliases (conflicts with legacy names fail closed). `.env.local` is loaded by CLI scripts. `npm run db:probe:bolt` makes read-only API checks, not database certification.
- `.env.example` lists variables. `npm run db:check-config` checks syntax/opt-ins offline, without logging values; success does not verify remote access.
- Keep elevated keys server-only and outside Git/chat/browser bundles. Confirm secrets reach the Next.js runtime, not only Bolt Edge Functions.
- KYC/email/scanner/avatars and public registration remain separate explicit opt-ins. New clients remain pending, with four zero-balance wallets, until manual review.

## Resend standby

- Sender and Reply-To prepared as contact@helvetiaflow.com. Defaults apply only when variables are absent.
- RESEND_API_KEY remains private/unset; RESEND_DELIVERY_ENABLED=false. Adding a key never implicitly enables sending. No provider account, DNS, SMTP, scheduler or webhook provisioned.
- `npm run mail:check-config` loads .env.local and checks syntax offline without logging values or sending. See docs/resend-setup.md.
- Auth emails require separate provider SMTP configuration. Documents/KYC remain separate disabled opt-ins; no automatic recipient assignment.

## Validation

- `npm run typecheck`, `npm test`, `npm run build`.
- Database kit tests use embedded PostgreSQL and a simulated Auth contract, not a real Bolt deployment.
- No deployment, database application, external payment or bank holdings verification should be inferred from a successful local test.
