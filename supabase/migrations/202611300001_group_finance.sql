-- Private group registry. NOT a banking/payment connector. Run in the ADMIN project only.
-- No demo users, opening balances, real IBAN/card generation or public-form collection.
begin;
create schema if not exists group_private;
revoke all on schema group_private from public, anon, authenticated;

create table group_private.workspaces (
  id uuid primary key default gen_random_uuid(),
  label text not null check (length(label) between 3 and 100),
  mode text not null check (mode in ('sandbox','internal')),
  created_at timestamptz not null default now()
);
create table group_private.members (
  workspace_id uuid not null references group_private.workspaces(id),
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('owner','operator','reviewer','auditor')),
  active boolean not null default true,
  primary key (workspace_id,user_id)
);
create table group_private.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references group_private.workspaces(id),
  kind text not null check (kind in ('person','business')),
  name text not null check (length(name) between 2 and 150),
  email text not null check (length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  status text not null default 'pending' check (status in ('pending','active','suspended','blocked','archived')),
  kyc text not null default 'pending' check (kyc in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  unique(workspace_id,id), unique(workspace_id,email)
);
create table group_private.accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references group_private.workspaces(id),
  client_id uuid not null,
  number text not null unique,
  kind text not null check (kind in ('current','business')),
  currency text not null check (currency in ('EUR','USD','GBP','CHF')),
  region text not null check (region in ('FR','DE','LV','GB')),
  status text not null default 'active' check (status in ('active','suspended','blocked','closed')),
  created_at timestamptz not null default now(),
  unique(workspace_id,id),
  foreign key (workspace_id,client_id) references group_private.clients(workspace_id,id)
);
create table group_private.operations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references group_private.workspaces(id),
  kind text not null check (kind in ('deposit','withdrawal','transfer')),
  amount_minor bigint not null check (amount_minor between 1 and 1000000000000),
  currency text not null check (currency in ('EUR','USD','GBP','CHF')),
  source_id uuid,
  destination_id uuid,
  reference text not null check (length(reference) between 3 and 160),
  status text not null default 'pending' check (status in ('pending','posted','rejected')),
  created_by uuid not null references auth.users(id),
  reviewed_by uuid references auth.users(id),
  review_reason text,
  reversal_of uuid,
  created_at timestamptz not null default now(),
  posted_at timestamptz,
  unique(workspace_id,id),
  foreign key (workspace_id,source_id) references group_private.accounts(workspace_id,id),
  foreign key (workspace_id,destination_id) references group_private.accounts(workspace_id,id),
  foreign key (workspace_id,reversal_of) references group_private.operations(workspace_id,id),
  check ((kind='deposit' and source_id is null and destination_id is not null)
      or (kind='withdrawal' and source_id is not null and destination_id is null)
      or (kind='transfer' and source_id is not null and destination_id is not null and source_id<>destination_id)),
  check (reviewed_by is null or reviewed_by<>created_by)
);
create unique index one_active_reversal on group_private.operations(reversal_of) where reversal_of is not null and status<>'rejected';
create table group_private.entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  operation_id uuid not null,
  account_id uuid, -- NULL = group clearing counterpart, never a customer account.
  currency text not null check (currency in ('EUR','USD','GBP','CHF')),
  amount_minor bigint not null check (amount_minor<>0),
  created_at timestamptz not null default now(),
  foreign key (workspace_id,operation_id) references group_private.operations(workspace_id,id),
  foreign key (workspace_id,account_id) references group_private.accounts(workspace_id,id)
);
create index on group_private.entries(workspace_id,account_id,currency);
create index on group_private.operations(workspace_id,created_at desc);
create table group_private.audit (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references group_private.workspaces(id),
  actor_id uuid not null references auth.users(id),
  action text not null,
  entity_id uuid,
  reason text not null check (length(reason) between 3 and 250),
  created_at timestamptz not null default now()
);
create table group_private.commands (
  workspace_id uuid not null references group_private.workspaces(id),
  request_id uuid not null,
  actor_id uuid not null,
  action text not null,
  fingerprint text not null,
  result jsonb not null,
  primary key(workspace_id,request_id)
);
create table group_private.notices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references group_private.workspaces(id),
  title text not null check (length(title) between 3 and 150),
  body text not null check (length(body) between 3 and 2000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
); -- Drafts only. No claim that a message has been delivered.

-- Defense in depth: private schema, no grants and RLS on every table.
alter table group_private.workspaces enable row level security;
alter table group_private.members enable row level security;
alter table group_private.clients enable row level security;
alter table group_private.accounts enable row level security;
alter table group_private.operations enable row level security;
alter table group_private.entries enable row level security;
alter table group_private.audit enable row level security;
alter table group_private.commands enable row level security;
alter table group_private.notices enable row level security;
revoke all on all tables in schema group_private from public, anon, authenticated;

create function group_private.authorize(p_workspace uuid, p_roles text[]) returns text
language plpgsql security definer set search_path='' as $$
declare v_role text; v_mode text;
begin
  select m.role,w.mode into v_role,v_mode
    from group_private.members m join group_private.workspaces w on w.id=m.workspace_id
    join auth.users u on u.id=m.user_id
    where m.workspace_id=p_workspace and m.user_id=auth.uid() and m.active and u.email_confirmed_at is not null;
  if v_role is null or not (v_role=any(p_roles)) then raise exception 'group_access_denied' using errcode='42501'; end if;
  if v_mode='internal' and coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'group_mfa_required' using errcode='42501'; end if;
  return v_role;
end $$;

create function group_private.immutable_record() returns trigger
language plpgsql set search_path='' as $$ begin raise exception 'group_immutable_record'; end $$;
create trigger entries_immutable before update or delete on group_private.entries for each row execute function group_private.immutable_record();
create trigger audit_immutable before update or delete on group_private.audit for each row execute function group_private.immutable_record();
create trigger commands_immutable before update or delete on group_private.commands for each row execute function group_private.immutable_record();

-- Deferred validation also protects against an accidentally incomplete posting in future RPCs.
create function group_private.check_posting() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_op uuid; v_workspace uuid; v_status text; v_count bigint; v_total numeric;
begin
  if TG_TABLE_NAME='operations' then v_op:=NEW.id; else v_op:=NEW.operation_id; end if;
  v_workspace:=NEW.workspace_id;
  select status into v_status from group_private.operations where id=v_op and workspace_id=v_workspace;
  select count(*),coalesce(sum(e.amount_minor),0) into v_count,v_total from group_private.entries e where e.operation_id=v_op and e.workspace_id=v_workspace;
  if (v_status='posted' and (v_count<>2 or v_total<>0)) or (v_status<>'posted' and v_count<>0) then raise exception 'group_unbalanced_posting'; end if;
  if v_status='posted' and exists(select 1 from group_private.operations o where o.id=v_op and (
    not exists(select 1 from group_private.entries e where e.operation_id=o.id and e.account_id is not distinct from o.source_id and e.amount_minor=-o.amount_minor) or
    not exists(select 1 from group_private.entries e where e.operation_id=o.id and e.account_id is not distinct from o.destination_id and e.amount_minor=o.amount_minor))) then raise exception 'group_invalid_counterpart'; end if;
  if exists (select 1 from group_private.entries e join group_private.operations o on o.id=e.operation_id
    left join group_private.accounts a on a.id=e.account_id
    where e.operation_id=v_op and (e.currency<>o.currency or (a.id is not null and a.currency<>e.currency))) then raise exception 'group_currency_mismatch'; end if;
  return null;
end $$;
create constraint trigger entries_balanced after insert on group_private.entries deferrable initially deferred for each row execute function group_private.check_posting();
create constraint trigger operations_balanced after insert or update on group_private.operations deferrable initially deferred for each row execute function group_private.check_posting();

create function public.group_workspaces() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'label',w.label,'mode',w.mode,'role',m.role) order by w.created_at),'[]'::jsonb)
  from group_private.workspaces w join group_private.members m on m.workspace_id=w.id
  join auth.users u on u.id=m.user_id
  where m.user_id=auth.uid() and m.active and u.email_confirmed_at is not null;
$$;

create function public.group_snapshot(p_workspace uuid, p_query text default '') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_role text; v_result jsonb;
begin
  v_role:=group_private.authorize(p_workspace,array['owner','operator','reviewer','auditor']);
  if length(p_query)>100 then raise exception 'group_invalid_query'; end if;
  select jsonb_build_object(
    'workspace',to_jsonb(w),'role',v_role,
    'metrics',jsonb_build_object(
      'clients',(select count(*) from group_private.clients where workspace_id=w.id),
      'active_accounts',(select count(*) from group_private.accounts where workspace_id=w.id and status='active'),
      'restricted_accounts',(select count(*) from group_private.accounts where workspace_id=w.id and status in ('suspended','blocked')),
      'posted_operations',(select count(*) from group_private.operations where workspace_id=w.id and status='posted'),
      'pending_operations',(select count(*) from group_private.operations where workspace_id=w.id and status='pending')),
    'balances',coalesce((select jsonb_agg(to_jsonb(b)) from (select currency,sum(amount_minor)::text as amount_minor from group_private.entries where workspace_id=w.id and account_id is not null group by currency order by currency) b),'[]'::jsonb),
    'clients',coalesce((select jsonb_agg(to_jsonb(c)) from (select c.* from group_private.clients c where c.workspace_id=w.id and
      (p_query='' or c.name ilike '%'||p_query||'%' or c.email ilike '%'||p_query||'%' or exists(select 1 from group_private.accounts a where a.client_id=c.id and a.number ilike '%'||p_query||'%')) order by c.created_at desc limit 100) c),'[]'::jsonb),
    'accounts',coalesce((select jsonb_agg(to_jsonb(a)) from (select a.*,c.name as client_name,coalesce((select sum(e.amount_minor) from group_private.entries e where e.account_id=a.id),0)::text as balance_minor from group_private.accounts a join group_private.clients c on c.id=a.client_id where a.workspace_id=w.id order by a.created_at desc limit 100) a),'[]'::jsonb),
    'operations',coalesce((select jsonb_agg(to_jsonb(o)) from (select o.*,o.amount_minor::text as amount_minor_text from group_private.operations o where o.workspace_id=w.id and (p_query='' or o.reference ilike '%'||p_query||'%') order by o.created_at desc limit 100) o),'[]'::jsonb),
    'monthly',coalesce((select jsonb_agg(to_jsonb(m)) from (select to_char(date_trunc('month',posted_at),'YYYY-MM') as month,currency,kind,sum(amount_minor)::text as amount_minor from group_private.operations where workspace_id=w.id and status='posted' and posted_at>=date_trunc('month',now())-interval '5 months' group by 1,2,3 order by 1,2,3) m),'[]'::jsonb),
    'audit',coalesce((select jsonb_agg(to_jsonb(a)) from (select * from group_private.audit where workspace_id=w.id order by created_at desc limit 100) a),'[]'::jsonb),
    'members',coalesce((select jsonb_agg(to_jsonb(m)) from (select m.user_id,m.role,m.active from group_private.members m where m.workspace_id=w.id) m),'[]'::jsonb),
    'notices',coalesce((select jsonb_agg(to_jsonb(n)) from (select * from group_private.notices where workspace_id=w.id order by created_at desc limit 50) n),'[]'::jsonb)
  ) into v_result from group_private.workspaces w where w.id=p_workspace;
  return v_result;
end $$;

create function public.group_mutate(p_workspace uuid,p_action text,p_data jsonb,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  v_role text; v_mode text; v_id uuid; v_account group_private.accounts%rowtype;
  v_client group_private.clients%rowtype; v_op group_private.operations%rowtype;
  v_old group_private.commands%rowtype; v_fingerprint text; v_result jsonb;
  v_source uuid; v_destination uuid; v_amount bigint; v_currency text;
  v_balance numeric; v_reason text; v_status text; v_kind text; v_member uuid;
begin
  if p_request_id is null or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>8000 then raise exception 'group_invalid_command'; end if;
  -- All mutations in one workspace serialize on this row, including approvals/status changes.
  perform 1 from group_private.workspaces where id=p_workspace for update;
  v_role:=group_private.authorize(p_workspace,array['owner','operator','reviewer']);
  select mode into v_mode from group_private.workspaces where id=p_workspace;
  v_fingerprint:=encode(sha256(convert_to(p_data::text,'UTF8')),'hex');
  select * into v_old from group_private.commands where workspace_id=p_workspace and request_id=p_request_id;
  if found then
    if v_old.actor_id<>auth.uid() or v_old.action<>p_action or v_old.fingerprint<>v_fingerprint then raise exception 'group_idempotency_conflict'; end if;
    return v_old.result;
  end if;
  v_reason:=btrim(coalesce(p_data->>'reason',''));
  if length(v_reason) not between 3 and 250 then raise exception 'group_reason_required'; end if;
  if p_action in ('client_create','client_update','account_create','operation_request','operation_reverse','notice_draft') and v_role not in ('owner','operator') then raise exception 'group_access_denied' using errcode='42501'; end if;
  if p_action in ('client_status','client_kyc','account_status','operation_approve','operation_reject') and v_role not in ('owner','reviewer') then raise exception 'group_access_denied' using errcode='42501'; end if;

  case p_action
  when 'client_create' then
    insert into group_private.clients(workspace_id,kind,name,email) values(p_workspace,p_data->>'kind',btrim(p_data->>'name'),lower(btrim(p_data->>'email'))) returning id into v_id;
  when 'client_update' then
    v_id:=(p_data->>'id')::uuid;
    update group_private.clients set
      kyc=case when name<>btrim(p_data->>'name') or email<>lower(btrim(p_data->>'email')) then 'pending' else kyc end,
      status=case when v_mode='internal' and status='active' and (name<>btrim(p_data->>'name') or email<>lower(btrim(p_data->>'email'))) then 'pending' else status end,
      name=btrim(p_data->>'name'),email=lower(btrim(p_data->>'email'))
      where id=v_id and workspace_id=p_workspace and status<>'archived';
    if not found then raise exception 'group_not_found'; end if;
  when 'client_status', 'client_kyc' then
    v_id:=(p_data->>'id')::uuid;
    select * into v_client from group_private.clients where id=v_id and workspace_id=p_workspace;
    if not found or v_client.status='archived' then raise exception 'group_not_found'; end if;
    v_status:=p_data->>'status';
    if p_action='client_kyc' then
      update group_private.clients set kyc=v_status,status=case when v_status='rejected' then 'blocked' else status end where id=v_id;
    else
      if v_status='active' and v_mode='internal' and v_client.kyc<>'verified' then raise exception 'group_kyc_required'; end if;
      if v_status='archived' and exists(select 1 from group_private.accounts where client_id=v_id and status<>'closed') then raise exception 'group_close_accounts_first'; end if;
      update group_private.clients set status=v_status where id=v_id;
    end if;
  when 'account_create' then
    select * into v_client from group_private.clients where id=(p_data->>'client_id')::uuid and workspace_id=p_workspace;
    if not found or v_client.status<>'active' or (v_mode='internal' and v_client.kyc<>'verified') then raise exception 'group_client_not_ready'; end if;
    insert into group_private.accounts(workspace_id,client_id,number,kind,currency,region)
    values(p_workspace,v_client.id,case when v_mode='sandbox' then 'TEST-' else 'INT-' end||replace(gen_random_uuid()::text,'-',''),p_data->>'kind',p_data->>'currency',p_data->>'region') returning id into v_id;
  when 'account_status' then
    v_id:=(p_data->>'id')::uuid; v_status:=p_data->>'status';
    select * into v_account from group_private.accounts where id=v_id and workspace_id=p_workspace;
    if not found or v_account.status='closed' then raise exception 'group_not_found'; end if;
    if v_status='closed' and (exists(select 1 from group_private.entries where account_id=v_id group by account_id having sum(amount_minor)<>0) or exists(select 1 from group_private.operations where (source_id=v_id or destination_id=v_id) and status='pending')) then raise exception 'group_account_not_empty'; end if;
    update group_private.accounts set status=v_status where id=v_id;
  when 'operation_request' then
    v_kind:=p_data->>'kind'; v_source:=nullif(p_data->>'source_id','')::uuid; v_destination:=nullif(p_data->>'destination_id','')::uuid;
    if coalesce(p_data->>'amount_minor','') !~ '^[1-9][0-9]{0,12}$' then raise exception 'group_invalid_amount'; end if;
    v_amount:=(p_data->>'amount_minor')::bigint; v_currency:=p_data->>'currency';
    if exists(select 1 from group_private.accounts a join group_private.clients c on c.id=a.client_id where a.id in(v_source,v_destination) and (a.workspace_id<>p_workspace or a.currency<>v_currency or a.status<>'active' or c.status<>'active' or (v_mode='internal' and c.kyc<>'verified'))) then raise exception 'group_account_not_ready'; end if;
    insert into group_private.operations(workspace_id,kind,amount_minor,currency,source_id,destination_id,reference,created_by)
    values(p_workspace,v_kind,v_amount,v_currency,v_source,v_destination,btrim(p_data->>'reference'),auth.uid()) returning id into v_id;
  when 'operation_reverse' then
    select * into v_op from group_private.operations where id=(p_data->>'id')::uuid and workspace_id=p_workspace;
    if not found or v_op.status<>'posted' or v_op.reversal_of is not null then raise exception 'group_reversal_not_allowed'; end if;
    insert into group_private.operations(workspace_id,kind,amount_minor,currency,source_id,destination_id,reference,created_by,reversal_of)
    values(p_workspace,case v_op.kind when 'deposit' then 'withdrawal' when 'withdrawal' then 'deposit' else 'transfer' end,
      v_op.amount_minor,v_op.currency,v_op.destination_id,v_op.source_id,'Contre-écriture '||v_op.id::text,auth.uid(),v_op.id) returning id into v_id;
  when 'operation_approve', 'operation_reject' then
    v_id:=(p_data->>'id')::uuid;
    select * into v_op from group_private.operations where id=v_id and workspace_id=p_workspace for update;
    if not found or v_op.status<>'pending' then raise exception 'group_operation_not_pending'; end if;
    if v_op.created_by=auth.uid() then raise exception 'group_second_person_required'; end if;
    if p_action='operation_reject' then
      update group_private.operations set status='rejected',reviewed_by=auth.uid(),review_reason=v_reason where id=v_id;
    else
      if exists(select 1 from group_private.accounts a join group_private.clients c on c.id=a.client_id where a.id in(v_op.source_id,v_op.destination_id) and (a.status<>'active' or c.status<>'active' or (v_mode='internal' and c.kyc<>'verified'))) then raise exception 'group_account_not_ready'; end if;
      if v_op.source_id is not null then
        select coalesce(sum(amount_minor),0) into v_balance from group_private.entries where account_id=v_op.source_id;
        if v_balance<v_op.amount_minor then raise exception 'group_insufficient_balance'; end if;
      end if;
      insert into group_private.entries(workspace_id,operation_id,account_id,currency,amount_minor) values
        (p_workspace,v_id,v_op.source_id,v_op.currency,-v_op.amount_minor),
        (p_workspace,v_id,v_op.destination_id,v_op.currency,v_op.amount_minor);
      update group_private.operations set status='posted',reviewed_by=auth.uid(),review_reason=v_reason,posted_at=now() where id=v_id;
    end if;
  when 'notice_draft' then
    insert into group_private.notices(workspace_id,title,body,created_by) values(p_workspace,btrim(p_data->>'title'),btrim(p_data->>'body'),auth.uid()) returning id into v_id;
  when 'member_set' then
    if v_role<>'owner' then raise exception 'group_access_denied' using errcode='42501'; end if;
    select id into v_member from auth.users where lower(email)=lower(btrim(p_data->>'email')) and email_confirmed_at is not null;
    if v_member is null or v_member=auth.uid() then raise exception 'group_member_not_eligible'; end if;
    -- Owner provisioning/removal remains an out-of-band operator procedure.
    if (p_data->>'role') not in ('operator','reviewer','auditor') or exists(select 1 from group_private.members where workspace_id=p_workspace and user_id=v_member and role='owner') then raise exception 'group_owner_protected'; end if;
    insert into group_private.members(workspace_id,user_id,role,active) values(p_workspace,v_member,p_data->>'role',(p_data->>'active')::boolean)
      on conflict(workspace_id,user_id) do update set role=excluded.role,active=excluded.active;
    v_id:=v_member;
  else raise exception 'group_unknown_command';
  end case;
  v_result:=jsonb_build_object('id',v_id,'action',p_action);
  insert into group_private.audit(workspace_id,actor_id,action,entity_id,reason) values(p_workspace,auth.uid(),p_action,v_id,v_reason);
  insert into group_private.commands values(p_workspace,p_request_id,auth.uid(),p_action,v_fingerprint,v_result);
  return v_result;
end $$;

-- Functions default to PUBLIC execute in PostgreSQL: revoke explicitly.
revoke all on all functions in schema group_private from public, anon, authenticated;
revoke all on function public.group_workspaces() from public, anon;
revoke all on function public.group_snapshot(uuid,text) from public, anon;
revoke all on function public.group_mutate(uuid,text,jsonb,uuid) from public, anon;
grant execute on function public.group_workspaces() to authenticated;
grant execute on function public.group_snapshot(uuid,text) to authenticated;
grant execute on function public.group_mutate(uuid,text,jsonb,uuid) to authenticated;
commit;
