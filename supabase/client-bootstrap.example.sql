-- LEGACY template for migration 002 ONLY. After migration 003, profiles/wallets are automatic.
-- Do NOT run this template after 003; use the integrated admin invitation and activation.
-- CLIENT project secure SQL console ONLY, after client-migrations/202611300002_client_portal.sql.
-- Template refuses to create an Auth user and adds NO MONEY, transaction or administrator.
-- Replace the example email after the client has confirmed it; never commit a real email here.
begin;
do $$
declare subject uuid;
begin
 select id into subject from auth.users
  where lower(email)='replace-confirmed-client@example.invalid' and email_confirmed_at is not null;
 if subject is null then raise exception 'Create and confirm the CLIENT identity first, then replace the example email';end if;
 if exists(select 1 from client_private.profiles where user_id=subject) then raise exception 'Profile already exists; review the existing mapping, do not duplicate';end if;
 insert into client_private.profiles(user_id,name) values(subject,'Nom à contrôler');
 insert into client_private.accounts(user_id,label,currency) values(subject,'Compte de gestion principal','EUR');
 -- kyc=pending; balance=0. No initial credit, no ID automatically verified.
end $$;
commit;
