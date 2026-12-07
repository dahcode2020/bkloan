/*
# Create the loan_applications table

1. Purpose
The public site (loan simulator + financing application form) currently generates a
PDF locally. This table gives the project a home for submitted financing applications,
so they can be stored and reviewed instead of living only in the visitor's browser.

2. New Tables
- `loan_applications`
  - `id` (uuid, primary key) — unique reference of the application.
  - `expertise` (text) — requested service: 'Prêt', 'Investissement' or 'Crédit-bail'.
  - `amount_cents` (bigint) — requested amount, stored in cents to avoid rounding.
  - `currency` (text) — EUR, USD, GBP or CHF (same choices as the simulator).
  - `repayment_months` (integer) — repayment duration in months, 1 to 360.
  - `annual_rate_percent` (numeric) — nominal annual rate from the simulator bands.
  - `grace_months` (integer) — grace period granted by the amount band.
  - `total_months` (integer) — grace + repayment duration.
  - `total_interest_cents` (bigint) — estimated total interest, in cents.
  - `total_repayment_cents` (bigint) — estimated total repayment, in cents.
  - `values` (jsonb) — every field of the application form (identity, employment,
    income, declaration), exactly as validated by the app.
  - `status` (text) — 'nouvelle' by default; staff can mark it
    'en_examen', 'acceptee' or 'refusee'.
  - `created_at` (timestamp) — when the application was submitted.

3. Security
- Row Level Security is ENABLED on the table.
- The application form has no sign-in: anonymous visitors may INSERT a new
  application (WITH CHECK only — they can never read or change anything).
- Signed-in (authenticated) staff can SELECT applications to review them and
  UPDATE the `status` column only; they cannot DELETE anything (audit trail).
- Privileges are granted explicitly to `anon` (insert only) and `authenticated`
  (select + status update), plus `service_role` for server-side tooling.

4. Notes
- The migration is idempotent (IF NOT EXISTS / DROP POLICY IF EXISTS) and safe to
  re-run, and works on a brand-new empty database.
- No personal data is seeded; the table starts empty.
*/

CREATE TABLE IF NOT EXISTS public.loan_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expertise text NOT NULL CHECK (expertise IN ('Prêt', 'Investissement', 'Crédit-bail')),
  amount_cents bigint NOT NULL CHECK (amount_cents BETWEEN 500000 AND 100000000000000),
  currency text NOT NULL CHECK (currency IN ('EUR', 'USD', 'GBP', 'CHF')),
  repayment_months integer NOT NULL CHECK (repayment_months BETWEEN 1 AND 360),
  annual_rate_percent numeric(6, 2) NOT NULL CHECK (annual_rate_percent >= 0),
  grace_months integer NOT NULL CHECK (grace_months BETWEEN 0 AND 36),
  total_months integer NOT NULL CHECK (total_months BETWEEN 1 AND 400),
  total_interest_cents bigint NOT NULL CHECK (total_interest_cents >= 0),
  total_repayment_cents bigint NOT NULL CHECK (total_repayment_cents >= 0),
  values jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(values) = 'object'),
  status text NOT NULL DEFAULT 'nouvelle' CHECK (status IN ('nouvelle', 'en_examen', 'acceptee', 'refusee')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS loan_applications_created_at_idx
  ON public.loan_applications (created_at DESC);

ALTER TABLE public.loan_applications ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.loan_applications TO anon;
GRANT SELECT ON public.loan_applications TO authenticated;
GRANT UPDATE (status) ON public.loan_applications TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.loan_applications TO service_role;

DROP POLICY IF EXISTS "Visitors can submit an application" ON public.loan_applications;
CREATE POLICY "Visitors can submit an application"
ON public.loan_applications FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Staff can review applications" ON public.loan_applications;
CREATE POLICY "Staff can review applications"
ON public.loan_applications FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Staff can update application status" ON public.loan_applications;
CREATE POLICY "Staff can update application status"
ON public.loan_applications FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
