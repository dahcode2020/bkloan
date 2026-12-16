-- CLIENT project only, after 002–009. Identifiers, NOT bank accounts or payment references.
-- Keep invalid checksum 00. Never rewrite operation UUIDs, amounts or immutable history.
begin;
lock table client_private.profiles,client_private.accounts,client_private.beneficiaries,
 client_private.staff,client_private.finance_settings in share row exclusive mode;

-- Retired identifiers remain reserved; generated identifiers are reserved atomically.
create table if not exists client_private.reference_registry (
 reference text primary key,created_at timestamptz not null default now()
);
create table if not exists client_private.reference_rotations (
 old_reference text primary key,new_reference text not null unique references client_private.reference_registry(reference),
 subject_kind text not null check(subject_kind in ('profile','staff','treasury')),subject_id uuid,
 rotated_at timestamptz not null default now(),migration text not null default '202611300010_random_internal_references'
);
insert into client_private.reference_registry(reference)
 select identifier from client_private.profiles union select identifier from client_private.staff
 union select number from client_private.accounts union select number from client_private.beneficiaries
 union select treasury_identifier from client_private.finance_settings where treasury_identifier is not null
on conflict do nothing;

create or replace function client_private.reference_digits(p_length integer) returns text
language plpgsql set search_path='' as $$
declare result text:='';sample integer;digit text;begin
 if p_length is null or p_length not between 1 and 23 then raise exception 'portal_invalid_reference_length';end if;
 while length(result)<p_length loop
  -- UUID randomness, with byte rejection to avoid modulo bias. Not an authentication secret.
  sample:=('x'||substr(replace(pg_catalog.gen_random_uuid()::text,'-',''),1,2))::bit(8)::integer;
  if sample>=250 then continue;end if;
  digit:=(sample%10)::text;
  if digit='0' and (result='' or right(result,1)='0') then continue;end if;
  result:=result||digit;
 end loop;
 return result;
end $$;
create or replace function client_private.new_reference(p_country text default 'FR') returns text
language plpgsql set search_path='' as $$
declare c text:=upper(p_country);prefix text;n integer;candidate text;attempt integer;begin
 -- Preserve country lengths and deliberately non-routable 00; payload has no adjacent zeroes.
 select x.prefix,x.n into prefix,n from (values
  ('LV','LV00DEMO',13),('FR','FR00',23),('ES','ES00',20),('DE','DE00',18),
  ('IT','IT00X',22),('BE','BE00',12),('CH','CH00',17)
 ) as x(country,prefix,n) where x.country=c;
 if not found then return null;end if;
 for attempt in 1..100 loop
  candidate:=prefix||client_private.reference_digits(n);
  if exists(select 1 from client_private.profiles where identifier=candidate)
   or exists(select 1 from client_private.staff where identifier=candidate) then continue;end if;
  insert into client_private.reference_registry(reference) values(candidate) on conflict do nothing;
  if found then return candidate;end if;
 end loop;
 raise exception 'portal_reference_generation_failed';
end $$;

-- Rotate the padded legacy values only. Reapplying the migration does not rotate new values.
do $$declare item record;fresh text;begin
 for item in select user_id,identifier,country from client_private.profiles where substring(identifier from 5)~'00' or substring(identifier from 5)~'^0' loop
  fresh:=client_private.new_reference(item.country);
  insert into client_private.reference_rotations(old_reference,new_reference,subject_kind,subject_id) values(item.identifier,fresh,'profile',item.user_id);
 end loop;
 for item in select admin_subject,identifier from client_private.staff where substring(identifier from 5)~'00' or substring(identifier from 5)~'^0' loop
  fresh:=client_private.new_reference(left(item.identifier,2));
  insert into client_private.reference_rotations(old_reference,new_reference,subject_kind,subject_id) values(item.identifier,fresh,'staff',item.admin_subject);
 end loop;
 -- A treasury reference can outlive the staff member that initialized it.
 for item in select treasury_identifier from client_private.finance_settings where treasury_identifier is not null
  and not exists(select 1 from client_private.reference_rotations where old_reference=treasury_identifier)
  and (substring(treasury_identifier from 5)~'00' or substring(treasury_identifier from 5)~'^0') loop
  fresh:=client_private.new_reference(left(item.treasury_identifier,2));
  insert into client_private.reference_rotations(old_reference,new_reference,subject_kind) values(item.treasury_identifier,fresh,'treasury');
 end loop;
end $$;
update client_private.beneficiaries b set number=r.new_reference from client_private.reference_rotations r where b.number=r.old_reference;
update client_private.accounts a set number=r.new_reference from client_private.reference_rotations r where a.number=r.old_reference;
update client_private.profiles p set identifier=r.new_reference from client_private.reference_rotations r where p.identifier=r.old_reference;
update client_private.staff s set identifier=r.new_reference from client_private.reference_rotations r where s.identifier=r.old_reference;
update client_private.finance_settings f set treasury_identifier=r.new_reference from client_private.reference_rotations r where f.treasury_identifier=r.old_reference;

-- Owner-only audit map; not an alias that silently redirects old destinations.
alter table client_private.reference_registry enable row level security;
alter table client_private.reference_rotations enable row level security;
revoke all on client_private.reference_registry,client_private.reference_rotations from public,anon,authenticated,service_role;
drop trigger if exists reference_rotations_immutable on client_private.reference_rotations;
create trigger reference_rotations_immutable before update or delete on client_private.reference_rotations for each row execute function client_private.immutable();
revoke all on function client_private.reference_digits(integer),client_private.new_reference(text) from public,anon,authenticated,service_role;
commit;
