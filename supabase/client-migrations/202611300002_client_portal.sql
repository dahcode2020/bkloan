-- CLIENT identity project ONLY, not the ADMIN project. Independent, fail-closed projection.
-- No cross-project identity-by-email, public balances, credentials or payment executor.
begin;
create schema if not exists client_private;
revoke all on schema client_private from public, anon, authenticated;
create table client_private.profiles (
 user_id uuid primary key references auth.users(id), name text not null check(length(name) between 2 and 150),
 address text not null default '' check(length(address)<=500), phone text not null default '' check(length(phone)<=30),
 kyc text not null default 'pending' check(kyc in ('pending','verified','rejected')),
 status text not null default 'active' check(status in ('active','blocked'))
);
create table client_private.accounts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references client_private.profiles(user_id),
 number text not null unique default ('INT-'||upper(replace(gen_random_uuid()::text,'-',''))) check(number ~ '^INT-[A-Z0-9-]{4,60}$'),
 label text not null check(length(label) between 2 and 100),currency text not null check(currency in ('EUR','CHF','USD','GBP')),
 status text not null default 'active' check(status in ('active','blocked','closed'))
);
-- Read model: imported ONLY by a trusted reconciliation process/console. Not a second payment ledger.
-- external_reference must be an immutable, unique reference in the authoritative source.
create table client_private.transactions (
 id uuid primary key default gen_random_uuid(), account_id uuid not null references client_private.accounts(id),
 kind text not null check(kind in ('deposit','withdrawal','transfer')),
 amount_minor bigint not null check(amount_minor between -1000000000000 and 1000000000000 and amount_minor<>0),
 reference text not null check(length(reference) between 3 and 160),external_reference text not null unique,
 created_at timestamptz not null default now()
);
create table client_private.beneficiaries (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references client_private.profiles(user_id),
 name text not null check(length(name) between 2 and 100),number text not null check(number ~ '^INT-[A-Z0-9-]{4,60}$'),
 unique(user_id,number)
);
create table client_private.requests (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references client_private.profiles(user_id),
 kind text not null check(kind in ('deposit','withdrawal','transfer','profile_change','account_open','account_close','loan','support','complaint','suspicious','freeze')),
 account_id uuid references client_private.accounts(id),amount_minor bigint check(amount_minor between 1 and 1000000000000),
 currency text check(currency in ('EUR','CHF','USD','GBP')),data jsonb not null default '{}',
 status text not null default 'pending' check(status in ('pending','rejected','completed','cancelled')),
 created_at timestamptz not null default now()
);
create index requests_owner_time on client_private.requests(user_id,created_at desc);
create index transactions_account_time on client_private.transactions(account_id,created_at desc);
create table client_private.notifications (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references client_private.profiles(user_id),
 title text not null check(length(title)<=150),body text not null check(length(body)<=2000),read boolean not null default false,
 created_at timestamptz not null default now()
);
create table client_private.messages (
 id uuid primary key default gen_random_uuid(),request_id uuid not null references client_private.requests(id),
 body text not null check(length(body) between 1 and 4000),created_at timestamptz not null default now()
);
create table client_private.commands (
 user_id uuid not null references client_private.profiles(user_id),request_id uuid not null,command text not null,data jsonb not null,
 result jsonb not null,created_at timestamptz not null default now(),primary key(user_id,request_id)
);
do $$ declare t text; begin
 foreach t in array array['profiles','accounts','transactions','beneficiaries','requests','notifications','messages','commands'] loop
  execute format('alter table client_private.%I enable row level security',t);
  execute format('revoke all on client_private.%I from public,anon,authenticated',t);
 end loop;
end $$;
create function client_private.immutable() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'portal_immutable'; end $$;
create trigger transactions_immutable before update or delete on client_private.transactions for each row execute function client_private.immutable();
create trigger commands_immutable before update or delete on client_private.commands for each row execute function client_private.immutable();
create function client_private.check_identity(p_financial boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); begin
 if u is null or not exists(select 1 from auth.users where id=u and email_confirmed_at is not null) then raise exception 'portal_access_denied'; end if;
 if not exists(select 1 from client_private.profiles where user_id=u) then raise exception 'portal_unlinked'; end if;
 if (p_financial or exists(select 1 from auth.mfa_factors where user_id=u and status='verified')) and coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'portal_mfa_required';end if;
 return u;
end $$;
create function client_private.balance(p_account uuid) returns bigint language sql stable set search_path='' as $$
 select coalesce(sum(amount_minor),0)::bigint from client_private.transactions where account_id=p_account;
$$;
create function client_private.reserved(p_account uuid) returns bigint language sql stable set search_path='' as $$
 select coalesce(sum(amount_minor),0)::bigint from client_private.requests where account_id=p_account and kind in ('withdrawal','transfer') and status='pending';
$$;
create function public.client_portal_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity();result jsonb; begin
 select jsonb_build_object(
 'profile',(select to_jsonb(p)-'user_id' from client_private.profiles p where user_id=u),
 'accounts',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'number',a.number,'label',a.label,'currency',a.currency,'status',a.status,'balance_minor',client_private.balance(a.id)::text,'reserved_minor',client_private.reserved(a.id)::text) order by a.number) from client_private.accounts a where a.user_id=u),'[]'),
 'transactions',coalesce((select jsonb_agg(to_jsonb(t)-'external_reference'||jsonb_build_object('amount_minor',t.amount_minor::text) order by t.created_at desc,t.id) from client_private.transactions t join client_private.accounts a on a.id=t.account_id where a.user_id=u),'[]'),
 'requests',coalesce((select jsonb_agg(to_jsonb(r)-'user_id'||jsonb_build_object('amount_minor',r.amount_minor::text) order by r.created_at desc,r.id) from client_private.requests r where r.user_id=u),'[]'),
 'beneficiaries',coalesce((select jsonb_agg(to_jsonb(b)-'user_id' order by b.name,b.id) from client_private.beneficiaries b where b.user_id=u),'[]'),
 'notifications',coalesce((select jsonb_agg(to_jsonb(n)-'user_id' order by n.created_at desc,n.id) from client_private.notifications n where n.user_id=u),'[]'),
 'messages',coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at,m.id) from client_private.messages m join client_private.requests r on r.id=m.request_id where r.user_id=u),'[]')
 ) into result; return result;
end $$;
create function public.client_portal_command(p_command text,p_data jsonb,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity();p client_private.profiles; a client_private.accounts; dest client_private.accounts;
 old client_private.commands; r client_private.requests; n bigint; ident uuid:=gen_random_uuid();result jsonb; allowed text[];
begin
 if p_request_id is null or p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>8000 then raise exception 'portal_invalid';end if;
 -- Serialize all this client's commands (reservation/idempotency/quota), including parallel sessions.
 select * into p from client_private.profiles where user_id=u for update;
 select * into old from client_private.commands where user_id=u and request_id=p_request_id;
 if found then
  if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;
  return old.result;
 end if;
 if (select count(*) from client_private.commands where user_id=u and created_at>now()-interval '1 hour')>=30 then raise exception 'portal_rate_limit';end if;
 if p.status='blocked' and p_command not in ('support','complaint','suspicious','cancel','notification_read') then raise exception 'portal_blocked';end if;
 case p_command
 when 'deposit','withdrawal' then allowed:=array['account_id','amount_minor','reference','method'];
 when 'transfer' then allowed:=array['account_id','amount_minor','reference','destination'];
 when 'beneficiary_add' then allowed:=array['name','number'];
 when 'beneficiary_update' then allowed:=array['id','name','number'];
 when 'beneficiary_delete','cancel','notification_read' then allowed:=array['id'];
 when 'profile_change' then allowed:=array['name','address','phone'];
 when 'account_open' then allowed:=array['currency'];
 when 'account_close' then allowed:=array['account_id'];
 when 'loan' then allowed:=array['amount_minor','currency','message'];
 when 'support','complaint','suspicious','freeze' then allowed:=array['message'];
 else raise exception 'portal_invalid';end case;
 if exists(select 1 from jsonb_object_keys(p_data) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_data ? k or jsonb_typeof(p_data->k)<>'string') then raise exception 'portal_invalid';end if;
 if p_command in ('deposit','withdrawal','transfer','beneficiary_add','beneficiary_update','beneficiary_delete','account_close','loan','profile_change') then
  perform client_private.check_identity(true);
 end if;
 if p_command in ('deposit','withdrawal','transfer','loan') and p.kyc<>'verified' then raise exception 'portal_kyc_required';end if;
 if p_command in ('deposit','withdrawal','transfer','loan') then
  if coalesce(p_data->>'amount_minor','') !~ '^[1-9][0-9]{0,12}$' then raise exception 'portal_invalid';end if;
  n:=(p_data->>'amount_minor')::bigint;if n>1000000000000 then raise exception 'portal_invalid';end if;
 end if;
 if p_command in ('deposit','withdrawal','transfer','account_close') then
  select * into a from client_private.accounts where id=(p_data->>'account_id')::uuid and user_id=u for update;
  if not found or a.status<>'active' then raise exception 'portal_account_invalid';end if;
  if p_command in ('deposit','withdrawal','transfer') then
   if exists(select 1 from client_private.requests where account_id=a.id and kind='account_close' and status='pending') then raise exception 'portal_account_invalid';end if;
   if length(p_data->>'reference') not between 3 and 160 then raise exception 'portal_invalid';end if;
   if p_command<>'transfer' and p_data->>'method' not in ('bank_transfer','manual') then raise exception 'portal_invalid';end if;
   if p_command in ('withdrawal','transfer') and client_private.balance(a.id)-client_private.reserved(a.id)<n then raise exception 'portal_insufficient_balance';end if;
   if p_command='transfer' then
    select d.* into dest from client_private.accounts d join client_private.profiles dp on dp.user_id=d.user_id where d.number=p_data->>'destination' and d.status='active' and dp.status='active' and dp.kyc='verified' for update of d;
    if dest.id is null or exists(select 1 from client_private.requests where account_id=dest.id and kind='account_close' and status='pending') or dest.id=a.id or dest.currency<>a.currency or (dest.user_id<>u and not exists(select 1 from client_private.beneficiaries where user_id=u and number=dest.number)) then raise exception 'portal_account_invalid';end if;
   end if;
  else
   if client_private.balance(a.id)<>0 or exists(select 1 from client_private.requests where status='pending' and (account_id=a.id or (kind='transfer' and data->>'destination'=a.number))) then raise exception 'portal_account_not_empty';end if;
  end if;
 elsif p_command in ('beneficiary_add','beneficiary_update') then
  if length(p_data->>'name') not between 2 and 100 or coalesce(p_data->>'number','') !~ '^INT-[A-Z0-9-]{4,60}$' then raise exception 'portal_invalid';end if;
  -- No beneficiary lookup endpoint: never disclose another customer's profile or balances.
  if p_command='beneficiary_add' then
   insert into client_private.beneficiaries(id,user_id,name,number) values(ident,u,p_data->>'name',p_data->>'number');
  else
   update client_private.beneficiaries set name=p_data->>'name',number=p_data->>'number' where id=(p_data->>'id')::uuid and user_id=u;
   if not found then raise exception 'portal_access_denied';end if;
  end if;
 elsif p_command='beneficiary_delete' then
  delete from client_private.beneficiaries where id=(p_data->>'id')::uuid and user_id=u;
  if not found then raise exception 'portal_access_denied';end if;
 elsif p_command='notification_read' then
  update client_private.notifications set read=true where id=(p_data->>'id')::uuid and user_id=u;
  if not found then raise exception 'portal_access_denied';end if;
 elsif p_command='cancel' then
  select * into r from client_private.requests where id=(p_data->>'id')::uuid and user_id=u for update;
  if not found or r.status<>'pending' or r.kind='freeze' then raise exception 'portal_not_pending';end if;
  update client_private.requests set status='cancelled' where id=r.id;
 elsif p_command='profile_change' then
  if length(p_data->>'name') not between 2 and 150 or length(p_data->>'address') not between 5 and 500 or length(p_data->>'phone')>30 or (p_data->>'phone'<>'' and p_data->>'phone'!~ '^\+?[0-9 ()-]{6,30}$') then raise exception 'portal_invalid';end if;
 elsif p_command in ('account_open','loan') then
  if p_data->>'currency' not in ('EUR','CHF','USD','GBP') then raise exception 'portal_invalid';end if;
 end if;
 if p_command in ('support','complaint','suspicious','freeze','loan') and length(coalesce(p_data->>'message','')) not between 10 and 2000 then raise exception 'portal_invalid';end if;
 if p_command in ('profile_change','account_open','account_close') and exists(select 1 from client_private.requests where user_id=u and kind=p_command and status='pending' and coalesce(account_id::text,'')=coalesce(a.id::text,'')) then raise exception 'portal_duplicate';end if;
 if p_command not in ('beneficiary_add','beneficiary_update','beneficiary_delete','cancel','notification_read') then
  if p_command='freeze' then update client_private.profiles set status='blocked' where user_id=u;end if;
  insert into client_private.requests(id,user_id,kind,account_id,amount_minor,currency,data)
   values(ident,u,p_command,a.id,n,coalesce(a.currency,p_data->>'currency'),p_data);
  insert into client_private.notifications(user_id,title,body) values(u,'Demande enregistrée','Votre demande est en attente de traitement. Aucun paiement bancaire n’a été exécuté. Référence : '||ident::text);
 end if;
 result:=jsonb_build_object('id',ident,'status','recorded');
 insert into client_private.commands(user_id,request_id,command,data,result) values(u,p_request_id,p_command,p_data,result);
 return result;
end $$;
-- Status notifications are internal only; a status change never posts an entry.
create function client_private.request_status_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status<>old.status then
  insert into client_private.notifications(user_id,title,body) values(new.user_id,'Mise à jour de votre demande','Dossier '||new.id::text||' : '||new.status||'. Consultez le suivi. Ce message ne prouve pas un paiement bancaire.');
 end if;
 return new;
end $$;
create trigger request_status_notice after update of status on client_private.requests for each row execute function client_private.request_status_notice();
create function client_private.identity_change() returns trigger language plpgsql set search_path='' as $$
begin if new.name<>old.name then new.kyc:='pending';end if;return new;end $$;
create trigger identity_change before update on client_private.profiles for each row execute function client_private.identity_change();
-- No authenticated path may edit balances, issue cards, approve requests, unfreeze or verify KYC.
revoke all on all functions in schema client_private from public,anon,authenticated;
revoke all on function public.client_portal_snapshot() from public,anon;
revoke all on function public.client_portal_command(text,jsonb,uuid) from public,anon;
grant execute on function public.client_portal_snapshot() to authenticated;
grant execute on function public.client_portal_command(text,jsonb,uuid) to authenticated;
commit;
