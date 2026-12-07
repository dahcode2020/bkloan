# Project memory

## Product intent & audience

- Next.js project named **Capitala** — financial services: homepage with an interactive **loan simulator (simulateur de prêt)** plus a financing application form.
- Public-facing site with no user sign-in; submissions handled anonymously, reviewed by internal staff.

## Brand personality & voice

- User communicates in French; respond in French by default.

## Visual design & UX direction

- Multi-section homepage; loan simulator and application form are key features (inputs + calculated results display; the form currently generates a PDF locally).
- No styling approach or design system confirmed yet.

## Decisions, constraints & rationale

- Framework: Next.js. Bolt preview workaround paths known (forced reload, new tab, mobile chat preview card) if preview issues recur.
- **Database (Supabase)**: created a `loan_applications` table for financing applications — amount, currency, duration, calculated rate/totals, form fields, and a status (`new`, under review, `accepted`, `declined`). Nothing is deleted (full audit record).
- **Security posture (intentional)**: RLS enabled; anonymous visitors may only INSERT (restricted columns — cannot set their own status); only signed-in staff can read applications or update the status column. Broader default grants were tightened deliberately.
- Pre-existing security warnings relate to reference SQL files for **separate private projects** (not applied, not part of this schema) — treat those notices as expected.
- The public application page promises visitors **"no saving by the site"**; form is therefore NOT yet connected to the database — wiring it requires updating that notice first.
- No `.bolt/prompt` file present; no explicit global instructions to follow.

## Open questions & assumptions

- Whether to wire the application form to `loan_applications` and update the "no saving" notice (offered, awaiting user decision).
- Staff authentication approach not yet defined (needed for the review workflow).
- Styling approach unconfirmed (Tailwind, CSS Modules, etc.); TypeScript assumed per Next.js conventions.
- Full business model / target audience still unknown beyond the loan simulator.