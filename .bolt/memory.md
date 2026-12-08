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
- Canonical CLIENT migrations: `supabase/client-migrations/` 002 through 011. Runtime RPC version remains 9.
- The code requires distinct ADMIN and CLIENT identity projects, compatible PostgreSQL/RPC and Auth/PKCE/invitation/TOTP APIs. Confirm actual Bolt capabilities before execution; a SQL database alone is insufficient.
- Generated SQL, verification files and SHA-256 manifest: `.cache/bolt-database/` (ignored, regenerated from canonical sources).
- Fresh install only, atomic transaction per target, refuses replay/existing application schemas. No fake Auth objects, demo users, opening funds, public storage or automatic financial activation.
- First owner requires an explicitly verified ADMIN UUID in CLIENT staff, via the private provisioning procedure. Never grant privileges from client metadata or an email-only match.
- `.env.example` lists variables. `npm run db:check-config` checks syntax/opt-ins offline, without logging values; success does not verify remote access.
- Keep elevated keys server-only and outside Git/chat/browser bundles. Confirm secrets reach the Next.js runtime, not only Bolt Edge Functions.
- KYC/email/scanner/avatars and public registration remain separate explicit opt-ins. New clients remain pending, with four zero-balance wallets, until manual review.

## Validation

- `npm run typecheck`, `npm test`, `npm run build`.
- Database kit tests use embedded PostgreSQL and a simulated Auth contract, not a real Bolt deployment.
- No deployment, database application, external payment or bank holdings verification should be inferred from a successful local test.

## Source branch integration

- Imported changes from `arena/a9ea950a-bkloan` at `c2f74ba6e5524b3e217fc43507e2f81350988eaf` without changing branches.
- Homepage redesign, Facebook visuals, security headers/callback guards, KYC document types, demo-only card sandbox and partial French/English/German/Spanish UI were transferred.
- Keep this branch's Bolt database kit and security audit. The fresh installer now includes 011, while runtime RPC version remains 9.
- Languages remain partial: see `docs/internationalisation.md`. Do not claim fully translated legal documents, PDFs, messages or all screens.
- Card sandbox is a non-persistent demonstration, not a working Skyflow integration. Never collect real card numbers, CVV or PIN here.
