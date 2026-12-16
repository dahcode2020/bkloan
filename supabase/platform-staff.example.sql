-- CLIENT project's secure console, after CLIENT migrations 002 + 003.
-- Verify the confirmed contact@helvetiaflow.com subject UUID in the separate ADMIN Auth console first.
-- This grants access to sensitive clients/treasury via the server bridge, NOT a client login.
-- Keep actual subjects, emails and keys out of commits/chat.
begin;
do $$
declare subject_text text:='REPLACE_WITH_CONFIRMED_ADMIN_AUTH_UID';subject uuid;
begin
 if subject_text !~ '^[0-9a-fA-F-]{36}$' then raise exception 'Replace the subject with a confirmed authorized ADMIN Auth UUID, not a client UUID';end if;
 subject:=subject_text::uuid;
 insert into client_private.staff(admin_subject,role) values(subject,'owner');
 -- No money, no bank funds assertion. Initial balances require explicit UI action + audit reason.
end $$;
commit;
