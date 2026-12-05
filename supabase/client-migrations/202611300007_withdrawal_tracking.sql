-- CLIENT only, after 002–006. Administrative steps only, never simulated bank settlement.
begin;
create table client_private.withdrawal_tracking(
 request_id uuid primary key references client_private.requests(id),steps jsonb not null,current_step int not null default 1 check(current_step between 1 and 9),active_code uuid,
 completed_at timestamptz,started_at timestamptz not null default now()
);
create table client_private.withdrawal_codes(
 id uuid primary key,request_id uuid not null references client_private.withdrawal_tracking(request_id),step int not null,channel text not null check(channel in ('platform','email')),
 code_hash text not null check(code_hash~'^[0-9a-f]{64}$'),sealed_code text check(length(sealed_code)<=200),recipient text,
 delivery_status text not null check(delivery_status in ('platform_ready','processing','accepted','failed','uncertain')),provider_id text,
 attempts int not null default 0 check(attempts between 0 and 5),used_at timestamptz,expires_at timestamptz not null default now()+interval '15 minutes',created_at timestamptz not null default now(),
 check((channel='platform' and sealed_code is not null and recipient is null) or (channel='email' and sealed_code is null and recipient is not null))
);
alter table client_private.withdrawal_tracking add constraint tracking_active_code foreign key(active_code) references client_private.withdrawal_codes(id);
create index withdrawal_codes_rate on client_private.withdrawal_codes(request_id,created_at);
create table client_private.withdrawal_messages(
 id uuid primary key,request_id uuid not null references client_private.withdrawal_tracking(request_id),author_kind text not null check(author_kind in ('client','admin','system')),author_id uuid,
 body text not null check(length(btrim(body)) between 3 and 2000),created_at timestamptz not null default now()
);
create index withdrawal_messages_request on client_private.withdrawal_messages(request_id,created_at);
create trigger withdrawal_messages_immutable before update or delete on client_private.withdrawal_messages for each row execute function client_private.immutable();
-- Snapshot helpers never expose hashes, encrypted codes or email addresses.
create function client_private.withdrawal_tracking_summary(p_id uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('request_id',r.id,'percent',case when t.completed_at is not null or t.request_id is null then 100 else (t.steps->(t.current_step-1)->>'percent')::int end,
 'steps',coalesce(t.steps,'[]'),'current_step',coalesce(t.current_step,0),'completed_at',coalesce(t.completed_at,case when t.request_id is null then pay.created_at end),'started_at',coalesce(t.started_at,pay.created_at),'request_status',r.status,
 'payment_recorded',coalesce(pay.status='posted',false),'payment_reversed',coalesce(pay.status='cancelled',false),'payment_recorded_at',pay.created_at)
 from client_private.requests r left join client_private.withdrawal_tracking t on t.request_id=r.id
 left join lateral(select status,created_at from client_private.operations where category='external_withdrawal' and metadata->>'request_id'=r.id::text order by created_at desc,id desc limit 1)pay on true
 where r.id=p_id and r.kind='withdrawal' and r.data->>'withdrawal_mode'='external_bank' and (t.request_id is not null or pay.created_at is not null)
$$;
create function client_private.tracking_writable(p_id uuid) returns void language plpgsql set search_path='' as $$begin
 if not exists(select 1 from client_private.requests r join client_private.profiles p on p.user_id=r.user_id join client_private.accounts a on a.id=r.account_id where r.id=p_id and r.kind='withdrawal' and r.data->>'withdrawal_mode'='external_bank' and r.status='pending' and p.status='active' and p.kyc='verified' and a.status='active') then raise exception 'portal_tracking_closed';end if;
end $$;
alter function public.client_admin_command(uuid,text,jsonb,uuid) rename to client_admin_command_v6;
revoke all on function public.client_admin_command_v6(uuid,text,jsonb,uuid) from public,anon,authenticated,service_role;
create function public.client_admin_command(p_actor uuid,p_command text,p_data jsonb,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare role text:=client_private.require_staff(p_actor,true);old client_private.admin_commands;r client_private.requests;steps jsonb;f jsonb;previous int:=0;result jsonb;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_command='withdrawal_record' and exists(select 1 from client_private.withdrawal_tracking where request_id=(p_data->>'id')::uuid and completed_at is null) then raise exception 'portal_tracking_incomplete';end if;
 if p_command not in ('withdrawal_tracking_start','withdrawal_tracking_message') then return public.client_admin_command_v6(p_actor,p_command,p_data,p_request_id);end if;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>20000 or p_request_id is null then raise exception 'portal_invalid';end if;
 select * into old from client_private.admin_commands where admin_subject=p_actor and request_id=p_request_id;
 if found then if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;return old.result;end if;
 if length(coalesce(btrim(p_data->>'reason'),'')) not between 3 and 500 or exists(select 1 from jsonb_each(p_data)e where jsonb_typeof(e.value)<>'string') then raise exception 'portal_invalid';end if;
 select * into r from client_private.requests where id=(p_data->>'id')::uuid for update;
 if not found then raise exception 'portal_account_invalid';end if;
 perform client_private.tracking_writable(r.id);
 if p_command='withdrawal_tracking_start' then
  if exists(select 1 from jsonb_object_keys(p_data)k where k<>all(array['id','steps','reason'])) then raise exception 'portal_invalid';end if;
  steps:=(p_data->>'steps')::jsonb;
  if steps is null or jsonb_typeof(steps) is distinct from 'array' or jsonb_array_length(steps) not between 1 and 8 then raise exception 'portal_invalid_steps';end if;
  for f in select * from jsonb_array_elements(steps) loop
   if jsonb_typeof(f) is distinct from 'object' or exists(select 1 from jsonb_object_keys(f)k where k<>all(array['percent','label','reason','notice'])) or not(f?&array['percent','label','reason','notice']) or jsonb_typeof(f->'percent')<>'number' or jsonb_typeof(f->'label')<>'string' or jsonb_typeof(f->'reason')<>'string' or jsonb_typeof(f->'notice')<>'string' then raise exception 'portal_invalid_steps';end if;
   if f->>'percent'!~'^[1-9][0-9]?$' or (f->>'percent')::int<=previous or length(btrim(f->>'label')) not between 3 and 100 or length(btrim(f->>'reason')) not between 3 and 500 or length(f->>'notice')>1000 then raise exception 'portal_invalid_steps';end if;
   previous:=(f->>'percent')::int;
  end loop;
  if exists(select 1 from client_private.withdrawal_tracking where request_id=r.id) then raise exception 'portal_duplicate';end if;
  insert into client_private.withdrawal_tracking(request_id,steps) values(r.id,steps);
  insert into client_private.withdrawal_messages(id,request_id,author_kind,author_id,body) values(gen_random_uuid(),r.id,'system',null,'Le suivi administratif a commencé. Aucun ordre bancaire n’est exécuté par ce parcours ; les codes sont gratuits.');
 else
  if exists(select 1 from jsonb_object_keys(p_data)k where k<>all(array['id','body','reason'])) or length(coalesce(btrim(p_data->>'body'),'')) not between 3 and 2000 then raise exception 'portal_invalid';end if;
  if not exists(select 1 from client_private.withdrawal_tracking where request_id=r.id) then raise exception 'portal_tracking_unavailable';end if;
  if (select count(*) from client_private.withdrawal_messages where author_id=p_actor and created_at>now()-interval '1 hour')>=100 then raise exception 'portal_rate_limit';end if;
  insert into client_private.withdrawal_messages(id,request_id,author_kind,author_id,body) values(p_request_id,r.id,'admin',p_actor,btrim(p_data->>'body'));
 end if;
 insert into client_private.notifications(user_id,title,body,event) values(r.user_id,'Suivi administratif du retrait','Une mise à jour privée est disponible dans Retraits. Aucun paiement requis pour obtenir un code ni aucune disponibilité bancaire garantie.','message_received');
 result:=jsonb_build_object('id',r.id,'status','recorded');insert into client_private.admin_commands values(p_actor,p_request_id,p_command,p_data,result,now());
 insert into client_private.admin_audit(admin_subject,action,entity_id,reason) values(p_actor,p_command,r.id,p_data->>'reason');return result;
end $$;
create function public.client_withdrawal_code_issue(p_actor uuid,p_request uuid,p_id uuid,p_step int,p_channel text,p_hash text,p_sealed text) returns jsonb language plpgsql security definer set search_path='' as $$
declare role text:=client_private.require_staff(p_actor,true);t client_private.withdrawal_tracking;mail text;begin
 perform 1 from client_private.finance_settings where id=true for update;perform client_private.tracking_writable(p_request);
 select * into t from client_private.withdrawal_tracking where request_id=p_request for update;
 if not found or t.completed_at is not null or t.current_step is distinct from p_step then raise exception 'portal_tracking_stale';end if;
 if p_id is null or p_channel not in ('platform','email') or p_hash is null or p_hash!~'^[0-9a-f]{64}$' or (p_channel='platform' and (p_sealed is null or length(p_sealed)>200)) or (p_channel='email' and p_sealed is not null) then raise exception 'portal_invalid';end if;
 if exists(select 1 from client_private.withdrawal_codes where id=p_id) then raise exception 'portal_duplicate';end if;
 if (select count(*) from client_private.withdrawal_codes where request_id=p_request and created_at>now()-interval '1 hour')>=20 or exists(select 1 from client_private.withdrawal_codes where request_id=p_request and step=p_step and created_at>now()-interval '1 minute') then raise exception 'portal_code_rate_limit';end if;
 if p_channel='email' then select u.email into mail from client_private.requests r join auth.users u on u.id=r.user_id where r.id=p_request and u.email_confirmed_at is not null;if mail is null then raise exception 'portal_account_invalid';end if;end if;
 insert into client_private.withdrawal_codes(id,request_id,step,channel,code_hash,sealed_code,recipient,delivery_status) values(p_id,p_request,p_step,p_channel,p_hash,p_sealed,mail,case when p_channel='platform' then 'platform_ready' else 'processing' end);
 update client_private.withdrawal_tracking set active_code=p_id where request_id=p_request;
 insert into client_private.withdrawal_messages(id,request_id,author_kind,body) values(gen_random_uuid(),p_request,'system',case when p_channel='platform' then 'Un code temporaire gratuit est disponible dans le suivi privé pour confirmer cette étape administrative.' else 'Un envoi de code temporaire gratuit par email est en cours. Seul le dernier code confirmé est utilisable.' end);
 insert into client_private.admin_audit(admin_subject,action,entity_id,reason) values(p_actor,'withdrawal_code_issue',p_request,'Code temporaire gratuit, canal '||p_channel||', étape '||p_step::text);
 return jsonb_build_object('id',p_id,'recipient',mail,'expires_at',now()+interval '15 minutes');
end $$;
create function public.client_withdrawal_code_finish(p_id uuid,p_status text,p_provider_id text default null) returns void language plpgsql security definer set search_path='' as $$begin
 if p_status not in ('accepted','failed','uncertain') or length(coalesce(p_provider_id,''))>120 or (p_status='accepted' and coalesce(p_provider_id,'')='') then raise exception 'portal_invalid';end if;
 perform 1 from client_private.finance_settings where id=true for update;
 update client_private.withdrawal_codes c set delivery_status=p_status,provider_id=p_provider_id where c.id=p_id and c.channel='email' and c.delivery_status='processing' and c.expires_at>now() and exists(select 1 from client_private.withdrawal_tracking t join client_private.requests r on r.id=t.request_id where t.active_code=c.id and t.current_step=c.step and r.status='pending');
 if not found then raise exception 'portal_tracking_stale';end if;
end $$;
create function public.client_withdrawal_tracking(p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity();s jsonb;c client_private.withdrawal_codes;begin
 if not exists(select 1 from client_private.requests where id=p_request and user_id=u) then raise exception 'portal_access_denied';end if;
 s:=client_private.withdrawal_tracking_summary(p_request);if s is null then raise exception 'portal_tracking_unavailable';end if;
 select code.* into c from client_private.withdrawal_codes code join client_private.withdrawal_tracking t on t.active_code=code.id where t.request_id=p_request;
 return s||jsonb_build_object('messages',coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at,m.id) from (select id,author_kind,body,created_at from client_private.withdrawal_messages where request_id=p_request order by created_at desc,id desc limit 100)m),'[]'),
 'code',case when c.id is null then null else jsonb_build_object('id',c.id,'channel',c.channel,'delivery_status',c.delivery_status,'expires_at',c.expires_at,'attempts',c.attempts,'used',c.used_at is not null) end,
 'sealed_code',case when c.channel='platform' and c.delivery_status='platform_ready' and c.used_at is null and c.attempts<5 and c.expires_at>now() and s->>'request_status'='pending' and exists(select 1 from client_private.profiles where user_id=u and status='active' and kyc='verified') and exists(select 1 from client_private.requests r join client_private.accounts a on a.id=r.account_id where r.id=p_request and a.status='active') then c.sealed_code else null end);
end $$;
create function public.client_withdrawal_code_validate(p_request uuid,p_code_id uuid,p_hash text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity(true);t client_private.withdrawal_tracking;c client_private.withdrawal_codes;n int;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if not exists(select 1 from client_private.requests where id=p_request and user_id=u) then raise exception 'portal_access_denied';end if;
 perform client_private.tracking_writable(p_request);
 select * into t from client_private.withdrawal_tracking where request_id=p_request for update;
 if not found or t.completed_at is not null or t.active_code is distinct from p_code_id then return jsonb_build_object('ok',false,'code','stale');end if;
 select * into c from client_private.withdrawal_codes where id=p_code_id for update;
 if c.step<>t.current_step or c.used_at is not null or c.expires_at<=now() or c.attempts>=5 or c.delivery_status not in ('platform_ready','accepted') or (c.channel='email' and c.recipient is distinct from (select email from auth.users where id=u)) then return jsonb_build_object('ok',false,'code','expired_or_unavailable');end if;
 if p_hash is null or p_hash!~'^[0-9a-f]{64}$' then return jsonb_build_object('ok',false,'code','invalid');end if;
 update client_private.withdrawal_codes set attempts=attempts+1 where id=c.id;
 if c.code_hash<>p_hash then return jsonb_build_object('ok',false,'code','incorrect','attempts_left',4-c.attempts);end if;
 update client_private.withdrawal_codes set used_at=now(),sealed_code=case when channel='platform' then 'consumed' else null end where id=c.id;
 n:=t.current_step+1;update client_private.withdrawal_tracking set current_step=n,active_code=null,completed_at=case when n>jsonb_array_length(steps) then now() end where request_id=p_request;
 insert into client_private.withdrawal_messages(id,request_id,author_kind,body) values(gen_random_uuid(),p_request,'system',case when n>jsonb_array_length(t.steps) then 'Étapes administratives terminées à 100 %. Cela ne confirme ni paiement ni réception des fonds.' else 'Étape administrative confirmée. Le dossier passe à l’étape suivante.' end);
 return jsonb_build_object('ok',true,'percent',case when n>jsonb_array_length(t.steps) then 100 else (t.steps->(n-1)->>'percent')::int end);
end $$;
create function public.client_withdrawal_message(p_request uuid,p_id uuid,p_body text) returns void language plpgsql security definer set search_path='' as $$declare u uuid:=client_private.check_identity(true);m client_private.withdrawal_messages;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if not exists(select 1 from client_private.requests where id=p_request and user_id=u) then raise exception 'portal_access_denied';end if;
 perform client_private.tracking_writable(p_request);
 if p_id is null or length(coalesce(btrim(p_body),'')) not between 3 and 2000 then raise exception 'portal_invalid';end if;
 select * into m from client_private.withdrawal_messages where id=p_id;
 if found then if m.request_id<>p_request or m.author_id is distinct from u or m.author_kind<>'client' or m.body<>btrim(p_body) then raise exception 'portal_idempotency_conflict';end if;return;end if;
 if (select count(*) from client_private.withdrawal_messages where author_id=u and author_kind='client' and created_at>now()-interval '1 hour')>=30 then raise exception 'portal_rate_limit';end if;
 insert into client_private.withdrawal_messages(id,request_id,author_kind,author_id,body) values(p_id,p_request,'client',u,btrim(p_body));
end $$;
create function public.client_admin_withdrawal_tracking(p_actor uuid,p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare role text:=client_private.require_staff(p_actor);s jsonb;begin
 s:=client_private.withdrawal_tracking_summary(p_request);if s is null then raise exception 'portal_tracking_unavailable';end if;
 return s||jsonb_build_object('messages',coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at,m.id) from (select id,author_kind,body,created_at from client_private.withdrawal_messages where request_id=p_request order by created_at desc,id desc limit 100)m),'[]'),
 'code',(select jsonb_build_object('id',c.id,'channel',c.channel,'delivery_status',c.delivery_status,'attempts',c.attempts,'expires_at',c.expires_at,'used',c.used_at is not null) from client_private.withdrawal_tracking t join client_private.withdrawal_codes c on c.id=t.active_code where t.request_id=p_request));
end $$;
alter function public.client_portal_snapshot() rename to client_portal_snapshot_v6;
revoke all on function public.client_portal_snapshot_v6() from public,anon,authenticated,service_role;
create function public.client_portal_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=client_private.check_identity();s jsonb:=public.client_portal_snapshot_v6();begin
 return s||jsonb_build_object('schema_version',7,'withdrawal_tracking',coalesce((select jsonb_agg(t) from (select client_private.withdrawal_tracking_summary(id)t from client_private.requests where user_id=u and kind='withdrawal')q where t is not null),'[]'));
end $$;
alter function public.client_admin_snapshot(uuid) rename to client_admin_snapshot_v6;
revoke all on function public.client_admin_snapshot_v6(uuid) from public,anon,authenticated,service_role;
create function public.client_admin_snapshot(p_actor uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare s jsonb:=public.client_admin_snapshot_v6(p_actor);begin
 return s||jsonb_build_object('schema_version',7,'withdrawal_tracking',coalesce((select jsonb_agg(t) from (select client_private.withdrawal_tracking_summary(id)t from client_private.requests where kind='withdrawal')q where t is not null),'[]'));
end $$;
create or replace function public.client_portal_capabilities() returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('schema_version',7)$$;
do $$declare t text;begin foreach t in array array['withdrawal_tracking','withdrawal_codes','withdrawal_messages'] loop execute format('alter table client_private.%I enable row level security',t);execute format('revoke all on client_private.%I from public,anon,authenticated,service_role',t);end loop;end $$;
revoke all on all functions in schema client_private from public,anon,authenticated,service_role;
revoke all on function public.client_withdrawal_tracking(uuid),public.client_withdrawal_code_validate(uuid,uuid,text),public.client_withdrawal_message(uuid,uuid,text),public.client_portal_snapshot() from public,anon;
grant execute on function public.client_withdrawal_tracking(uuid),public.client_withdrawal_code_validate(uuid,uuid,text),public.client_withdrawal_message(uuid,uuid,text),public.client_portal_snapshot() to authenticated;
revoke all on function public.client_withdrawal_code_issue(uuid,uuid,uuid,int,text,text,text),public.client_withdrawal_code_finish(uuid,text,text),public.client_admin_withdrawal_tracking(uuid,uuid),public.client_admin_command(uuid,text,jsonb,uuid),public.client_admin_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.client_withdrawal_code_issue(uuid,uuid,uuid,int,text,text,text),public.client_withdrawal_code_finish(uuid,text,text),public.client_admin_withdrawal_tracking(uuid,uuid),public.client_admin_command(uuid,text,jsonb,uuid),public.client_admin_snapshot(uuid) to service_role;
commit;
