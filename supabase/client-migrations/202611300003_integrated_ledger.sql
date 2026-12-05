-- CLIENT project, AFTER 202611300002. Internal accounting only, never proof of bank funds.
begin;
create sequence client_private.reference_sequence;
create function client_private.new_reference(p_country text default 'FR') returns text language plpgsql set search_path='' as $$
declare n text:=nextval('client_private.reference_sequence')::text;c text:=upper(p_country);begin
 -- Deliberately INVALID checksum 00: IBAN-shaped, never routable/claimable as a bank account.
 return case c when 'LV' then 'LV00DEMO'||lpad(n,13,'0') when 'FR' then 'FR00'||lpad(n,23,'0') when 'ES' then 'ES00'||lpad(n,20,'0') when 'DE' then 'DE00'||lpad(n,18,'0') when 'IT' then 'IT00X'||lpad(n,22,'0') when 'BE' then 'BE00'||lpad(n,12,'0') when 'CH' then 'CH00'||lpad(n,17,'0') else null end;
end $$;
alter table client_private.profiles add column identifier text unique,add column country text not null default 'FR',add column origin text not null default 'legacy';
alter table client_private.profiles add constraint profile_country check(country in ('LV','FR','ES','DE','IT','BE','CH'));
update client_private.profiles set identifier=client_private.new_reference(country);
alter table client_private.profiles alter column identifier set not null;
alter table client_private.profiles drop constraint profiles_status_check;
alter table client_private.profiles add constraint profiles_status_check check(status in ('pending','active','blocked'));
alter table client_private.profiles alter column status set default 'pending';
update client_private.profiles set status='pending' where kyc<>'verified' and status='active';
alter table client_private.accounts drop constraint accounts_number_key;
alter table client_private.accounts drop constraint accounts_number_check;
alter table client_private.accounts add constraint accounts_number_check check(number ~ '^(INT-[A-Z0-9-]{4,60}|(LV|FR|ES|DE|IT|BE|CH)00[A-Z0-9]{12,23})$');
alter table client_private.beneficiaries drop constraint beneficiaries_number_check;
alter table client_private.beneficiaries add constraint beneficiaries_number_check check(number ~ '^(INT-[A-Z0-9-]{4,60}|(LV|FR|ES|DE|IT|BE|CH)00[A-Z0-9]{12,23})$');
-- Collapse multiple old aliases of the same beneficiary before assigning its one client reference.
delete from client_private.beneficiaries b where b.id in (
 select id from (select b.id,row_number() over(partition by b.user_id,p.identifier order by b.id) n from client_private.beneficiaries b join client_private.accounts a on a.number=b.number join client_private.profiles p on p.user_id=a.user_id) x where n>1
);
-- Preserve previous INT beneficiary references during migration.
update client_private.beneficiaries b set number=p.identifier from client_private.accounts a join client_private.profiles p on p.user_id=a.user_id where b.number=a.number;
update client_private.accounts a set number=p.identifier from client_private.profiles p where p.user_id=a.user_id;
alter table client_private.accounts drop constraint accounts_currency_check;
alter table client_private.accounts add constraint accounts_currency_check check(currency in ('EUR','CHF','USD','CAD','GBP'));
alter table client_private.requests drop constraint requests_currency_check;
alter table client_private.requests add constraint requests_currency_check check(currency in ('EUR','CHF','USD','CAD','GBP'));
create table client_private.finance_settings(id boolean primary key default true check(id),treasury_identifier text,initialized boolean not null default false);
insert into client_private.finance_settings(id) values(true);
create table client_private.staff(admin_subject uuid primary key,role text not null check(role in ('owner','operator','auditor')),active boolean not null default true,identifier text not null unique default client_private.new_reference('CH'));
create table client_private.operations(
 id uuid primary key default gen_random_uuid(),category text not null,source_bucket text not null check(source_bucket in ('client','treasury','external')),source_id uuid references client_private.accounts(id),destination_bucket text not null check(destination_bucket in ('client','treasury','external')),destination_id uuid references client_private.accounts(id),
 amount_minor bigint not null check(amount_minor between 1 and 1000000000000),currency text not null check(currency in ('EUR','CHF','USD','CAD','GBP')),reference text not null check(length(reference) between 3 and 160),reason text not null,metadata jsonb not null default '{}',actor_client uuid references auth.users(id),actor_admin uuid,status text not null default 'posted' check(status in ('posted','cancelled')),reversal_of uuid unique references client_private.operations(id),created_at timestamptz not null default now(),
 check((source_bucket='client')=(source_id is not null)),check((destination_bucket='client')=(destination_id is not null)),check(source_bucket<>destination_bucket or source_id is distinct from destination_id)
);
create table client_private.ledger_entries(id uuid primary key default gen_random_uuid(),operation_id uuid not null references client_private.operations(id),bucket text not null check(bucket in ('client','treasury','external')),account_id uuid references client_private.accounts(id),currency text not null,amount_minor bigint not null check(amount_minor<>0),check((bucket='client')=(account_id is not null)));
create index ledger_operation on client_private.ledger_entries(operation_id);
create index ledger_treasury on client_private.ledger_entries(currency) where bucket='treasury';
create table client_private.admin_commands(admin_subject uuid not null,request_id uuid not null,command text not null,data jsonb not null,result jsonb not null,created_at timestamptz not null default now(),primary key(admin_subject,request_id));
create table client_private.admin_audit(id uuid primary key default gen_random_uuid(),admin_subject uuid not null,action text not null,entity_id uuid,reason text not null,created_at timestamptz not null default now());
create table client_private.request_notices(id uuid primary key default gen_random_uuid(),request_id uuid not null references client_private.requests(id),kind text not null check(kind in ('information','instruction','fee')),title text not null check(length(title) between 3 and 150),body text not null check(length(body) between 3 and 2000),amount_minor bigint check(amount_minor between 1 and 1000000000000),currency text check(currency in ('EUR','CHF','USD','CAD','GBP')),admin_subject uuid not null,created_at timestamptz not null default now(),check((kind='fee' and amount_minor is not null and currency is not null) or (kind<>'fee' and amount_minor is null and currency is null)));
-- Backfill previous imported movements, without changing their amounts/history.
alter table client_private.transactions add column operation_id uuid references client_private.operations(id);
drop trigger transactions_immutable on client_private.transactions;
do $$ declare t client_private.transactions;a client_private.accounts;op uuid;begin
 for t in select * from client_private.transactions order by created_at,id loop
  select * into a from client_private.accounts where id=t.account_id;
  insert into client_private.operations(category,source_bucket,source_id,destination_bucket,destination_id,amount_minor,currency,reference,reason,metadata,created_at)
  values('legacy_import',case when t.amount_minor>0 then 'external' else 'client' end,case when t.amount_minor<0 then a.id end,case when t.amount_minor>0 then 'client' else 'external' end,case when t.amount_minor>0 then a.id end,abs(t.amount_minor),a.currency,t.reference,'Reprise de projection antérieure, origine à rapprocher',jsonb_build_object('origin','legacy_unverified','external_reference',t.external_reference),t.created_at) returning id into op;
  insert into client_private.ledger_entries(operation_id,bucket,account_id,currency,amount_minor) values(op,'client',a.id,a.currency,t.amount_minor),(op,'external',null,a.currency,-t.amount_minor);
  update client_private.transactions set operation_id=op where id=t.id;
 end loop;
end $$;
alter table client_private.transactions alter column operation_id set not null;
create unique index transaction_leg on client_private.transactions(operation_id,account_id);
create trigger transactions_immutable before update or delete on client_private.transactions for each row execute function client_private.immutable();
create trigger entries_immutable before update or delete on client_private.ledger_entries for each row execute function client_private.immutable();
create trigger admin_audit_immutable before update or delete on client_private.admin_audit for each row execute function client_private.immutable();
create trigger admin_commands_immutable before update or delete on client_private.admin_commands for each row execute function client_private.immutable();
create trigger notices_immutable before update or delete on client_private.request_notices for each row execute function client_private.immutable();
create function client_private.check_balanced() returns trigger language plpgsql set search_path='' as $$
declare op client_private.operations;begin
 select * into op from client_private.operations where id=new.operation_id;
 if (select count(*) from client_private.ledger_entries where operation_id=op.id)<>2 or (select sum(amount_minor) from client_private.ledger_entries where operation_id=op.id)<>0 or exists(select 1 from client_private.ledger_entries where operation_id=op.id and (currency<>op.currency or abs(amount_minor)<>op.amount_minor or (amount_minor<0 and (bucket<>op.source_bucket or account_id is distinct from op.source_id)) or (amount_minor>0 and (bucket<>op.destination_bucket or account_id is distinct from op.destination_id)))) or (select count(*) from client_private.transactions where operation_id=op.id)<>(select count(*) from client_private.ledger_entries where operation_id=op.id and bucket='client') then raise exception 'portal_unbalanced';end if;
 return null;
end $$;
create constraint trigger balanced after insert on client_private.ledger_entries deferrable initially deferred for each row execute function client_private.check_balanced();
create function client_private.check_header() returns trigger language plpgsql set search_path='' as $$begin
 if (select count(*) from client_private.ledger_entries where operation_id=new.id)<>2 then raise exception 'portal_unbalanced';end if;return null;
end $$;
create constraint trigger header_balanced after insert on client_private.operations deferrable initially deferred for each row execute function client_private.check_header();
create function client_private.projection_guard() returns trigger language plpgsql set search_path='' as $$ begin
 if not exists(select 1 from client_private.ledger_entries where operation_id=new.operation_id and account_id=new.account_id and bucket='client' and amount_minor=new.amount_minor) then raise exception 'portal_projection_mismatch';end if;return new;
end $$;
create trigger projection_guard before insert on client_private.transactions for each row execute function client_private.projection_guard();
create function client_private.treasury_balance(p_currency text) returns bigint language sql stable set search_path='' as $$select coalesce(sum(amount_minor),0)::bigint from client_private.ledger_entries where bucket='treasury' and currency=p_currency$$;
-- Every financial/client/admin command acquires the same lock before any profile/account locks.
create function client_private.post(p_category text,p_source text,p_source_id uuid,p_destination text,p_destination_id uuid,p_amount bigint,p_currency text,p_reference text,p_reason text,p_client uuid default null,p_admin uuid default null,p_metadata jsonb default '{}',p_reversal uuid default null) returns uuid language plpgsql set search_path='' as $$
declare op uuid;leg record;a client_private.accounts;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_amount is null or p_amount not between 1 and 1000000000000 then raise exception 'portal_invalid';end if;
 if p_source='treasury' and client_private.treasury_balance(p_currency)<p_amount then raise exception 'portal_treasury_insufficient';end if;
 if p_source='client' and client_private.balance(p_source_id)-client_private.reserved(p_source_id)<p_amount then raise exception 'portal_insufficient_balance';end if;
 for a in select * from client_private.accounts where id in (p_source_id,p_destination_id) loop
  if a.currency<>p_currency or a.status='closed' then raise exception 'portal_account_invalid';end if;
 end loop;
 insert into client_private.operations(category,source_bucket,source_id,destination_bucket,destination_id,amount_minor,currency,reference,reason,actor_client,actor_admin,metadata,reversal_of)
 values(p_category,p_source,p_source_id,p_destination,p_destination_id,p_amount,p_currency,p_reference,p_reason,p_client,p_admin,p_metadata,p_reversal) returning id into op;
 insert into client_private.ledger_entries(operation_id,bucket,account_id,currency,amount_minor) values(op,p_source,p_source_id,p_currency,-p_amount),(op,p_destination,p_destination_id,p_currency,p_amount);
 for leg in select * from client_private.ledger_entries where operation_id=op and bucket='client' loop
  insert into client_private.transactions(account_id,kind,amount_minor,reference,external_reference,operation_id) values(leg.account_id,case when p_category in ('transfer','admin_transfer') then 'transfer' when leg.amount_minor>0 then 'deposit' else 'withdrawal' end,leg.amount_minor,p_reference,'ledger:'||op||':'||leg.account_id,op);
  insert into client_private.notifications(user_id,title,body) select user_id,'Opération interne comptabilisée',p_reference||' · '||p_currency||' · Référence '||op::text||'. Écriture de gestion, pas une preuve de paiement bancaire.' from client_private.accounts where id=leg.account_id;
 end loop;
 return op;
end $$;
-- Automatic profile and zero-balance wallets, never automatic activation/KYC.
create function client_private.provision_client() returns trigger language plpgsql security definer set search_path='' as $$
declare country text;ref text;nm text;cur text;begin
 if new.email is null then return new;end if;
 country:=coalesce(new.raw_user_meta_data->>'country','FR');if country not in ('LV','FR','ES','DE','IT','BE','CH') then country:='FR';end if;
 nm:=left(btrim(coalesce(new.raw_user_meta_data->>'full_name',split_part(new.email,'@',1))),150);if length(nm)<2 then nm:='Client à contrôler';end if;
 ref:=client_private.new_reference(country);
 insert into client_private.profiles(user_id,name,country,identifier,origin,status) values(new.id,nm,country,ref,'signup','pending') on conflict(user_id) do nothing;
 select identifier into ref from client_private.profiles where user_id=new.id;
 foreach cur in array array['EUR','CHF','USD','CAD'] loop
  if not exists(select 1 from client_private.accounts where user_id=new.id and currency=cur) then insert into client_private.accounts(user_id,number,label,currency) values(new.id,ref,'Compte interne '||cur,cur);end if;
 end loop;return new;
end $$;
create trigger provision_client after insert on auth.users for each row execute function client_private.provision_client();
-- Existing identities not yet provisioned: zero wallets, no implicit activation.
do $$ declare u auth.users;ref text;cur text;begin
 for u in select * from auth.users where email is not null loop
  ref:=client_private.new_reference('FR');
  insert into client_private.profiles(user_id,name,country,identifier,origin,status) values(u.id,case when length(split_part(u.email,'@',1))>=2 then left(split_part(u.email,'@',1),150) else 'Client à contrôler' end,'FR',ref,'signup','pending') on conflict(user_id) do nothing;
  select identifier into ref from client_private.profiles where user_id=u.id;
  foreach cur in array array['EUR','CHF','USD','CAD'] loop
   if not exists(select 1 from client_private.accounts where user_id=u.id and currency=cur) then insert into client_private.accounts(user_id,number,label,currency) values(u.id,ref,'Compte interne '||cur,cur);end if;
  end loop;
 end loop;
end $$;
-- No silent execution of old pending debit requests at migration.
update client_private.requests set status='cancelled' where kind in ('withdrawal','transfer') and status='pending';
alter function public.client_portal_command(text,jsonb,uuid) rename to client_portal_command_v1;
revoke all on function public.client_portal_command_v1(text,jsonb,uuid) from public,anon,authenticated,service_role;
alter function public.client_portal_snapshot() rename to client_portal_snapshot_v1;
revoke all on function public.client_portal_snapshot_v1() from public,anon,authenticated,service_role;
create function public.client_portal_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity();s jsonb;begin
 s:=public.client_portal_snapshot_v1();
 return s||jsonb_build_object('schema_version',3,'notices',coalesce((select jsonb_agg(to_jsonb(n)-'admin_subject'||jsonb_build_object('amount_minor',n.amount_minor::text) order by n.created_at desc) from client_private.request_notices n join client_private.requests r on r.id=n.request_id where r.user_id=u),'[]'));
end $$;
create function public.client_portal_command(p_command text,p_data jsonb,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity();p client_private.profiles;a client_private.accounts;dest client_private.accounts;old client_private.commands;n bigint;ident uuid:=gen_random_uuid();result jsonb;allowed text[];
begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>8000 or p_request_id is null then raise exception 'portal_invalid';end if;
 select * into old from client_private.commands where user_id=u and request_id=p_request_id;
 if found then if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;return old.result;end if;
 select * into p from client_private.profiles where user_id=u for update;
 if p.status<>'active' and p_command not in ('support','complaint','suspicious','cancel','notification_read') then raise exception 'portal_blocked';end if;
 if p_command not in ('deposit','withdrawal','transfer','beneficiary_add','beneficiary_update','account_open','loan') then return public.client_portal_command_v1(p_command,p_data,p_request_id);end if;
 perform client_private.check_identity(true);
 if (select count(*) from client_private.commands where user_id=u and created_at>now()-interval '1 hour')>=30 then raise exception 'portal_rate_limit';end if;
 case p_command when 'deposit','withdrawal' then allowed:=array['account_id','amount_minor','reference','method'];when 'transfer' then allowed:=array['account_id','amount_minor','reference','destination'];when 'beneficiary_add' then allowed:=array['name','number'];when 'beneficiary_update' then allowed:=array['id','name','number'];when 'account_open' then allowed:=array['currency'];when 'loan' then allowed:=array['currency','amount_minor','message'];end case;
 if exists(select 1 from jsonb_object_keys(p_data) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_data?k or jsonb_typeof(p_data->k)<>'string') then raise exception 'portal_invalid';end if;
 if p_command in ('deposit','withdrawal','transfer','loan') then
  if p.kyc<>'verified' then raise exception 'portal_kyc_required';end if;
  if coalesce(p_data->>'amount_minor','')!~'^[1-9][0-9]{0,12}$' then raise exception 'portal_invalid';end if;n:=(p_data->>'amount_minor')::bigint;if n>1000000000000 then raise exception 'portal_invalid';end if;
 end if;
 if p_command in ('deposit','withdrawal','transfer') then
  select * into a from client_private.accounts where id=(p_data->>'account_id')::uuid and user_id=u and status='active' for update;
  if not found or exists(select 1 from client_private.requests where account_id=a.id and kind='account_close' and status='pending') then raise exception 'portal_account_invalid';end if;
  if length(btrim(p_data->>'reference')) not between 3 and 160 then raise exception 'portal_invalid';end if;
  if p_command<>'transfer' and p_data->>'method' not in ('manual','bank_transfer') then raise exception 'portal_invalid';end if;
  if p_command='transfer' then
   select d.* into dest from client_private.accounts d join client_private.profiles dp on dp.user_id=d.user_id where d.number=p_data->>'destination' and d.currency=a.currency and d.id<>a.id and d.status='active' and dp.status='active' and dp.kyc='verified' order by d.id limit 1 for update of d;
   if dest.id is null or (dest.user_id<>u and not exists(select 1 from client_private.beneficiaries where user_id=u and number=dest.number)) or exists(select 1 from client_private.requests where account_id=dest.id and kind='account_close' and status='pending') then raise exception 'portal_account_invalid';end if;
   ident:=client_private.post('transfer','client',a.id,'client',dest.id,n,a.currency,p_data->>'reference','Virement autonome du client',u);
  elsif p_command='withdrawal' then
   ident:=client_private.post('withdrawal','client',a.id,'treasury',null,n,a.currency,p_data->>'reference','Retrait interne autonome vers trésorerie, sans paiement externe',u);
  else
   insert into client_private.requests(id,user_id,kind,account_id,amount_minor,currency,data) values(ident,u,'deposit',a.id,n,a.currency,p_data);
   insert into client_private.notifications(user_id,title,body) values(u,'Dépôt en attente de décision','Le dépôt sera crédité depuis la trésorerie interne après approbation. Aucun fonds bancaire reçu n’est attesté.');
  end if;
 elsif p_command in ('beneficiary_add','beneficiary_update') then
  if length(btrim(p_data->>'name')) not between 2 and 100 or (p_data->>'number')!~'^(INT-[A-Z0-9-]{4,60}|(LV|FR|ES|DE|IT|BE|CH)00[A-Z0-9]{12,23})$' then raise exception 'portal_invalid';end if;
  if p_command='beneficiary_add' then insert into client_private.beneficiaries(id,user_id,name,number) values(ident,u,p_data->>'name',p_data->>'number');else update client_private.beneficiaries set name=p_data->>'name',number=p_data->>'number' where id=(p_data->>'id')::uuid and user_id=u;if not found then raise exception 'portal_access_denied';end if;end if;
 else
  if p_data->>'currency' not in ('EUR','CHF','USD','CAD','GBP') then raise exception 'portal_invalid';end if;
  if p_command='loan' and length(coalesce(p_data->>'message','')) not between 10 and 2000 then raise exception 'portal_invalid';end if;
  if p_command='account_open' and (exists(select 1 from client_private.accounts where user_id=u and currency=p_data->>'currency' and status<>'closed') or exists(select 1 from client_private.requests where user_id=u and kind='account_open' and status='pending')) then raise exception 'portal_duplicate';end if;
  insert into client_private.requests(id,user_id,kind,amount_minor,currency,data) values(ident,u,p_command,n,p_data->>'currency',p_data);
 end if;
 result:=jsonb_build_object('id',ident,'status',case when p_command in ('withdrawal','transfer') then 'posted' else 'recorded' end);
 insert into client_private.commands(user_id,request_id,command,data,result) values(u,p_request_id,p_command,p_data,result);return result;
end $$;
create function client_private.require_staff(p_actor uuid,p_write boolean default false) returns text language plpgsql set search_path='' as $$ declare r text;begin
 select role into r from client_private.staff where admin_subject=p_actor and active;
 if r is null or (p_write and r='auditor') then raise exception 'portal_staff_denied';end if;return r;
end $$;
create function public.client_admin_snapshot(p_actor uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare role text:=client_private.require_staff(p_actor);begin
 return jsonb_build_object('schema_version',3,'role',role,'staff_identifier',(select identifier from client_private.staff where admin_subject=p_actor),'treasury_identifier',(select treasury_identifier from client_private.finance_settings),'initialized',(select initialized from client_private.finance_settings),
 'treasury',(select jsonb_agg(jsonb_build_object('currency',c,'balance_minor',client_private.treasury_balance(c)::text)) from unnest(array['EUR','CHF','USD','CAD','GBP']) c),
 'clients',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('email',u.email,'email_confirmed',u.email_confirmed_at is not null) order by p.name,p.user_id) from client_private.profiles p join auth.users u on u.id=p.user_id),'[]'),
 'accounts',coalesce((select jsonb_agg(to_jsonb(a)||jsonb_build_object('client_name',p.name,'identifier',p.identifier,'balance_minor',client_private.balance(a.id)::text) order by p.name,a.currency,a.id) from client_private.accounts a join client_private.profiles p on p.user_id=a.user_id),'[]'),
 'requests',coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('client_name',p.name,'identifier',p.identifier,'amount_minor',r.amount_minor::text) order by r.created_at desc,r.id) from client_private.requests r join client_private.profiles p on p.user_id=r.user_id),'[]'),
 'operations',coalesce((select jsonb_agg(to_jsonb(o)||jsonb_build_object('amount_minor',o.amount_minor::text) order by o.created_at desc,o.id) from client_private.operations o),'[]'),
 'notices',coalesce((select jsonb_agg(to_jsonb(n)||jsonb_build_object('amount_minor',n.amount_minor::text) order by n.created_at desc,n.id) from client_private.request_notices n),'[]'),
 'audit',coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at desc,a.id) from client_private.admin_audit a),'[]'));
end $$;
create function public.client_admin_command(p_actor uuid,p_command text,p_data jsonb,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare role text:=client_private.require_staff(p_actor,true);allowed text[];old client_private.admin_commands;p client_private.profiles;a client_private.accounts;r client_private.requests;o client_private.operations;ident uuid:=gen_random_uuid();n bigint;cur text;result jsonb;reason text;
begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>10000 or p_request_id is null then raise exception 'portal_invalid';end if;
 select * into old from client_private.admin_commands where admin_subject=p_actor and request_id=p_request_id;
 if found then if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;return old.result;end if;
 reason:=p_data->>'reason';if length(coalesce(btrim(reason),'')) not between 3 and 500 then raise exception 'portal_invalid';end if;
 case p_command
 when 'treasury_initialize' then allowed:=array['reason','acknowledgement'];
 when 'treasury_add' then allowed:=array['reason','amount_minor','currency','reference','external_name'];
 when 'admin_transfer' then allowed:=array['reason','amount_minor','account_id','reference'];
 when 'external_credit' then allowed:=array['reason','amount_minor','account_id','reference','external_name','external_number'];
 when 'client_status' then allowed:=array['reason','id','status'];
 when 'client_kyc' then allowed:=array['reason','id','kyc'];
 when 'client_update' then allowed:=array['reason','id','name','address','phone'];
 when 'account_status' then allowed:=array['reason','id','status'];
 when 'request_reject','request_process' then allowed:=array['reason','id','response'];
 when 'operation_reverse','operation_suspend' then allowed:=array['reason','id'];
 when 'notice_add' then allowed:=array['reason','id','kind','title','body','amount_minor','currency'];
 when 'client_invite_prepare' then allowed:=array['reason','email','name','country'];
 when 'client_mark_admin_created' then allowed:=array['reason','id'];
 else raise exception 'portal_invalid';end case;
 if exists(select 1 from jsonb_object_keys(p_data) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_data?k or jsonb_typeof(p_data->k)<>'string') then raise exception 'portal_invalid';end if;
 if p_command in ('treasury_initialize','treasury_add','client_kyc') and role<>'owner' then raise exception 'portal_staff_denied';end if;
 if p_command in ('treasury_add','admin_transfer','external_credit') or (p_command='notice_add' and p_data->>'kind'='fee') then
  if coalesce(p_data->>'amount_minor','')!~'^[1-9][0-9]{0,12}$' then raise exception 'portal_invalid';end if;n:=(p_data->>'amount_minor')::bigint;if n>1000000000000 then raise exception 'portal_invalid';end if;
 end if;
 if p_command in ('treasury_add','admin_transfer','external_credit') and length(btrim(p_data->>'reference')) not between 3 and 160 then raise exception 'portal_invalid';end if;
 if p_command in ('treasury_add','external_credit') and length(btrim(p_data->>'external_name')) not between 2 and 150 then raise exception 'portal_invalid';end if;
 if p_command='treasury_initialize' then
  if p_data->>'acknowledgement'<>'SOLDES_MANUELS_NON_JUSTIFIES' then raise exception 'portal_invalid';end if;
  if (select initialized from client_private.finance_settings) then raise exception 'portal_duplicate';end if;
  update client_private.finance_settings set initialized=true,treasury_identifier=(select identifier from client_private.staff where admin_subject=p_actor);
  foreach cur in array array['EUR','CHF','USD','CAD'] loop
   perform client_private.post('manual_opening','external',null,'treasury',null,10000000000,cur,'Initialisation manuelle déclarée',reason,null,p_actor,'{"origin":"manual_unverified","not_bank_funds":true}');
  end loop;
 elsif p_command='treasury_add' then
  cur:=p_data->>'currency';if cur not in ('EUR','CHF','USD','CAD','GBP') then raise exception 'portal_invalid';end if;
  ident:=client_private.post('manual_funding','external',null,'treasury',null,n,cur,p_data->>'reference',reason,null,p_actor,jsonb_build_object('external_name',p_data->>'external_name','origin','manual_unverified'));
 elsif p_command in ('admin_transfer','external_credit') then
  select * into a from client_private.accounts where id=(p_data->>'account_id')::uuid for update;
  select * into p from client_private.profiles where user_id=a.user_id;
  if a.id is null or a.status<>'active' or p.status<>'active' or p.kyc<>'verified' then raise exception 'portal_account_invalid';end if;
  if p_command='external_credit' and length(btrim(p_data->>'external_number')) not between 3 and 100 then raise exception 'portal_invalid';end if;
  ident:=client_private.post(p_command,case when p_command='admin_transfer' then 'treasury' else 'external' end,null,'client',a.id,n,a.currency,p_data->>'reference',reason,null,p_actor,jsonb_build_object('external_name',p_data->>'external_name','external_number',p_data->>'external_number','origin','manual_unverified'));
 elsif p_command in ('client_status','client_kyc','client_update','client_mark_admin_created') then
  ident:=(p_data->>'id')::uuid;select * into p from client_private.profiles where user_id=ident for update;if not found then raise exception 'portal_account_invalid';end if;
  if p_command='client_status' then
   if p_data->>'status' not in ('pending','active','blocked') then raise exception 'portal_invalid';end if;
   if p_data->>'status'='active' and (p.kyc<>'verified' or not exists(select 1 from auth.users where id=ident and email_confirmed_at is not null)) then raise exception 'portal_kyc_required';end if;
   update client_private.profiles set status=p_data->>'status' where user_id=ident;
  elsif p_command='client_kyc' then
   if p_data->>'kyc' not in ('pending','verified','rejected') then raise exception 'portal_invalid';end if;
   update client_private.profiles set kyc=p_data->>'kyc',status=case when p_data->>'kyc'='verified' then status else 'pending' end where user_id=ident;
  elsif p_command='client_update' then
   if length(btrim(p_data->>'name')) not between 2 and 150 or length(p_data->>'address')>500 or length(p_data->>'phone')>30 then raise exception 'portal_invalid';end if;
   update client_private.profiles set name=p_data->>'name',address=p_data->>'address',phone=p_data->>'phone',status='pending',kyc='pending' where user_id=ident;
  else update client_private.profiles set origin='admin' where user_id=ident;end if;
 elsif p_command='account_status' then
  ident:=(p_data->>'id')::uuid;select * into a from client_private.accounts where id=ident for update;
  if not found or p_data->>'status' not in ('active','blocked','closed') then raise exception 'portal_account_invalid';end if;
  if p_data->>'status'='active' and not exists(select 1 from client_private.profiles where user_id=a.user_id and status='active' and kyc='verified') then raise exception 'portal_kyc_required';end if;
  if p_data->>'status'='closed' and (client_private.balance(a.id)<>0 or exists(select 1 from client_private.requests where account_id=a.id and status='pending')) then raise exception 'portal_account_not_empty';end if;
  if a.status='closed' and p_data->>'status'<>'closed' then raise exception 'portal_account_invalid';end if;
  update client_private.accounts set status=p_data->>'status' where id=a.id;
  insert into client_private.notifications(user_id,title,body) values(a.user_id,'État de votre compte modifié',a.currency||' : '||(p_data->>'status')||'. Motif : '||reason);
 elsif p_command in ('request_reject','request_process','notice_add') then
  select * into r from client_private.requests where id=(p_data->>'id')::uuid for update;if not found then raise exception 'portal_not_pending';end if;ident:=r.id;
  if p_command='notice_add' then
   if p_data->>'kind' not in ('information','instruction','fee') or length(btrim(p_data->>'title')) not between 3 and 150 or length(btrim(p_data->>'body')) not between 3 and 2000 then raise exception 'portal_invalid';end if;
   if p_data->>'kind'='fee' and p_data->>'currency' not in ('EUR','CHF','USD','CAD','GBP') then raise exception 'portal_invalid';end if;
   insert into client_private.request_notices(request_id,kind,title,body,amount_minor,currency,admin_subject) values(r.id,p_data->>'kind',p_data->>'title',p_data->>'body',n,case when p_data->>'kind'='fee' then p_data->>'currency' end,p_actor) returning id into ident;
   insert into client_private.notifications(user_id,title,body) values(r.user_id,'Nouvelle notice distincte',p_data->>'title'||'. Information interne : aucun débit automatique, aucun fonds à débloquer contre paiement.');
  else
   if r.status<>'pending' then raise exception 'portal_not_pending';end if;
   if length(coalesce(btrim(p_data->>'response'),'')) not between 3 and 4000 then raise exception 'portal_invalid';end if;
   if p_command='request_process' then
    select * into p from client_private.profiles where user_id=r.user_id;
    if r.kind='deposit' then
     select * into a from client_private.accounts where id=r.account_id for update;
     if p.status<>'active' or p.kyc<>'verified' or a.status<>'active' or a.currency<>r.currency then raise exception 'portal_account_invalid';end if;
     perform client_private.post('deposit','treasury',null,'client',r.account_id,r.amount_minor,r.currency,r.data->>'reference',reason,null,p_actor,jsonb_build_object('request_id',r.id,'origin','internal_treasury'));
    elsif r.kind='profile_change' then
     update client_private.profiles set name=r.data->>'name',address=r.data->>'address',phone=r.data->>'phone',kyc='pending',status='pending' where user_id=r.user_id;
    elsif r.kind='account_open' then
     if exists(select 1 from client_private.accounts where user_id=r.user_id and currency=r.currency and status<>'closed') then raise exception 'portal_duplicate';end if;
     insert into client_private.accounts(user_id,number,label,currency) values(r.user_id,p.identifier,'Compte interne '||r.currency,r.currency);
    elsif r.kind='account_close' then
     select * into a from client_private.accounts where id=r.account_id for update;
     if client_private.balance(a.id)<>0 or exists(select 1 from client_private.requests where account_id=a.id and status='pending' and id<>r.id) then raise exception 'portal_account_not_empty';end if;
     update client_private.accounts set status='closed' where id=a.id;
    elsif r.kind in ('withdrawal','transfer') then raise exception 'portal_legacy_resubmit';
    end if;
   end if;
   update client_private.requests set status=case when p_command='request_reject' then 'rejected' else 'completed' end where id=r.id;
   insert into client_private.messages(request_id,body) values(r.id,p_data->>'response');
  end if;
 elsif p_command in ('operation_reverse','operation_suspend') then
  select * into o from client_private.operations where id=(p_data->>'id')::uuid for update;if not found then raise exception 'portal_account_invalid';end if;
  if p_command='operation_suspend' then
   ident:=coalesce(o.source_id,o.destination_id);if ident is null then raise exception 'portal_account_invalid';end if;
   update client_private.accounts set status='blocked' where id=ident and status<>'closed';if not found then raise exception 'portal_account_invalid';end if;
   insert into client_private.notifications(user_id,title,body) select user_id,'Compte interne bloqué','Blocage par un responsable. Motif : '||reason from client_private.accounts where id=ident;
  else
   if o.status<>'posted' or o.reversal_of is not null then raise exception 'portal_not_pending';end if;
   ident:=client_private.post('reversal',o.destination_bucket,o.destination_id,o.source_bucket,o.source_id,o.amount_minor,o.currency,'Annulation · '||left(o.reference,140),reason,null,p_actor,jsonb_build_object('reversal_of',o.id),o.id);
   update client_private.operations set status='cancelled' where id=o.id;
  end if;
 elsif p_command='client_invite_prepare' then
  if length(p_data->>'email')>254 or p_data->>'email'!~'^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or length(btrim(p_data->>'name')) not between 2 and 150 or p_data->>'country' not in ('LV','FR','ES','DE','IT','BE','CH') then raise exception 'portal_invalid';end if;
 end if;
 result:=jsonb_build_object('id',ident,'status','recorded');
 insert into client_private.admin_commands values(p_actor,p_request_id,p_command,p_data,result,now());
 insert into client_private.admin_audit(admin_subject,action,entity_id,reason) values(p_actor,p_command,ident,reason);
 return result;
end $$;
create function client_private.protect_operation() returns trigger language plpgsql set search_path='' as $$begin
 if tg_op='DELETE' then raise exception 'portal_immutable';end if;
 if to_jsonb(new)-'status'<>to_jsonb(old)-'status' or old.status<>'posted' or new.status<>'cancelled' or not exists(select 1 from client_private.operations where reversal_of=old.id) then raise exception 'portal_immutable';end if;return new;
end $$;
create trigger protect_operation before update or delete on client_private.operations for each row execute function client_private.protect_operation();
do $$declare t text;begin foreach t in array array['finance_settings','staff','operations','ledger_entries','admin_commands','admin_audit','request_notices'] loop
 execute format('alter table client_private.%I enable row level security',t);execute format('revoke all on client_private.%I from public,anon,authenticated,service_role',t);
end loop;end $$;
create function public.client_portal_capabilities() returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('schema_version',3)$$;
revoke all on function public.client_portal_capabilities() from public,anon;
grant execute on function public.client_portal_capabilities() to authenticated;
revoke all on all functions in schema client_private from public,anon,authenticated,service_role;
revoke all on function public.client_portal_snapshot(),public.client_portal_command(text,jsonb,uuid) from public,anon;
grant execute on function public.client_portal_snapshot(),public.client_portal_command(text,jsonb,uuid) to authenticated;
revoke all on function public.client_admin_snapshot(uuid),public.client_admin_command(uuid,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.client_admin_snapshot(uuid),public.client_admin_command(uuid,text,jsonb,uuid) to service_role;
commit;
