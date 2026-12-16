-- CLIENT only, after 002→005. Internal document review, not certified/automated KYC.
begin;
create table client_private.kyc_cases(
 id uuid primary key,user_id uuid not null references client_private.profiles(user_id),files jsonb not null,profile_context jsonb not null,
 status text not null default 'processing' check(status in ('processing','pending_review','approved','rejected','failed','uncertain','superseded')),
 lease uuid not null default gen_random_uuid(),attempts int not null default 1,locked_at timestamptz not null default now(),provider_id text,
 reviewed_by uuid,reviewed_at timestamptz,response text,created_at timestamptz not null default now()
);
create index kyc_user on client_private.kyc_cases(user_id,created_at desc,id);
create table client_private.client_photos(user_id uuid primary key references client_private.profiles(user_id),version uuid not null unique,webp bytea not null check(octet_length(webp) between 8 and 131072));
create table client_private.photo_jobs(id uuid primary key default gen_random_uuid(),user_id uuid not null references client_private.profiles(user_id),done boolean not null default false,created_at timestamptz not null default now());
create index photo_jobs_user_time on client_private.photo_jobs(user_id,created_at);
create function client_private.kyc_context(u uuid) returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('name',p.name,'address',p.address,'phone',p.phone,'email',a.email) from client_private.profiles p join auth.users a on a.id=p.user_id where p.user_id=u$$;
create function public.client_kyc_prepare(p_id uuid,p_files jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity(true);c client_private.kyc_cases;latest client_private.kyc_cases;token uuid:=gen_random_uuid();f jsonb;total int:=0;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if exists(select 1 from client_private.profiles where user_id=u and status='blocked') then raise exception 'portal_blocked';end if;
 if p_id is null or p_files is null or jsonb_typeof(p_files) is distinct from 'array' or jsonb_array_length(p_files)<>3 or octet_length(p_files::text)>5000 then raise exception 'portal_invalid';end if;
 if (select count(distinct x->>'kind') from jsonb_array_elements(p_files)x where x->>'kind' in ('identity','acceptance','partner_contract'))<>3 or (select count(distinct x->>'sha256') from jsonb_array_elements(p_files)x)<>3 then raise exception 'portal_kyc_documents';end if;
 for f in select * from jsonb_array_elements(p_files) loop
  if jsonb_typeof(f) is distinct from 'object' or exists(select 1 from jsonb_object_keys(f)k where k<>all(array['kind','name','sha256','mime','size'])) or exists(select 1 from unnest(array['kind','name','sha256','mime','size'])k where not f?k or jsonb_typeof(f->k)<>'string') then raise exception 'portal_invalid';end if;
  if length(f->>'name') not between 5 and 120 or f->>'name'~E'[\\\\/\r\n]' or f->>'name'!~*'\.(pdf|png|jpe?g)$' or f->>'sha256'!~'^[0-9a-f]{64}$' or f->>'mime' not in ('application/pdf','image/png','image/jpeg') or f->>'size'!~'^[1-9][0-9]{0,6}$' then raise exception 'portal_invalid';end if;
  total:=total+(f->>'size')::int;
 end loop;if total>3145728 then raise exception 'portal_kyc_size';end if;
 select * into c from client_private.kyc_cases where id=p_id for update;
 if found then
  if c.user_id<>u then raise exception 'portal_access_denied';end if;
  if c.files<>p_files then raise exception 'portal_idempotency_conflict';end if;
  if c.status in ('pending_review','approved','rejected','superseded') then return jsonb_build_object('allowed',false,'status',c.status);end if;
  if c.profile_context<>client_private.kyc_context(u) then raise exception 'portal_kyc_stale';end if;
  if c.attempts>=3 or c.created_at<now()-interval '20 hours' then raise exception 'portal_document_review';end if;
  if c.status='processing' and c.locked_at>now()-interval '10 minutes' then return jsonb_build_object('allowed',false,'status','processing');end if;
  update client_private.kyc_cases set status='processing',lease=token,attempts=attempts+1,locked_at=now() where id=p_id;
 else
  select * into latest from client_private.kyc_cases where user_id=u order by created_at desc,id desc limit 1 for update;
  if latest.id is not null and latest.status in ('processing','pending_review','uncertain') then
   if latest.profile_context=client_private.kyc_context(u) then raise exception 'portal_kyc_in_progress';end if;
   update client_private.kyc_cases set status='superseded' where id=latest.id;
  end if;
  if exists(select 1 from client_private.profiles where user_id=u and kyc='verified') then raise exception 'portal_kyc_already_verified';end if;
  if (select count(*) from client_private.kyc_cases where user_id=u and created_at>now()-interval '1 day')>=3 then raise exception 'portal_rate_limit';end if;
  insert into client_private.kyc_cases(id,user_id,files,profile_context,lease) values(p_id,u,p_files,client_private.kyc_context(u),token);
 end if;
 update client_private.profiles set kyc='pending',status='pending' where user_id=u;
 return jsonb_build_object('allowed',true,'lease',token,'status','processing');
end $$;
create function public.client_kyc_finish(p_id uuid,p_lease uuid,p_status text,p_provider_id text default null) returns void language plpgsql security definer set search_path='' as $$declare u uuid;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_status not in ('accepted','failed','uncertain') or length(coalesce(p_provider_id,''))>120 or (p_status='accepted' and coalesce(p_provider_id,'')='') then raise exception 'portal_invalid';end if;
 update client_private.kyc_cases set status=case when p_status='accepted' then 'pending_review' else p_status end,provider_id=p_provider_id where id=p_id and lease=p_lease and status='processing' returning user_id into u;
 if u is null then raise exception 'portal_stale_lease';end if;
 insert into client_private.notifications(user_id,title,body,event) values(u,case when p_status='accepted' then 'Dossier en attente de validation KYC' else 'Transmission KYC non confirmée' end,case when p_status='accepted' then 'Votre email de trois pièces a été accepté par le service email. Un responsable doit le vérifier ; aucun compte n’est activé automatiquement.' else 'Consultez Sécurité. Vérifiez la transmission avant de réessayer. Aucun dossier reçu ne peut être affirmé.' end,'kyc_status');
end $$;
create function public.client_photo_prepare() returns uuid language plpgsql security definer set search_path='' as $$declare u uuid:=client_private.check_identity(true);token uuid;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if exists(select 1 from client_private.profiles where user_id=u and status='blocked') then raise exception 'portal_blocked';end if;
 if (select count(*) from client_private.photo_jobs where user_id=u and created_at>now()-interval '1 hour')>=10 then raise exception 'portal_rate_limit';end if;
 update client_private.photo_jobs set done=true where user_id=u and not done;
 insert into client_private.photo_jobs(user_id) values(u) returning id into token;return token;
end $$;
create function public.client_photo_finish(p_token uuid,p_webp text) returns void language plpgsql security definer set search_path='' as $$declare u uuid;b bytea;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_webp is null or length(p_webp)>180000 then raise exception 'portal_invalid';end if;b:=decode(p_webp,'base64');
 if octet_length(b) not between 12 and 131072 or substring(b,1,4)<>decode('52494646','hex') or substring(b,9,4)<>decode('57454250','hex') then raise exception 'portal_invalid';end if;
 update client_private.photo_jobs set done=true where id=p_token and not done and created_at>now()-interval '10 minutes' returning user_id into u;
 if u is null then raise exception 'portal_stale_lease';end if;
 if exists(select 1 from client_private.profiles where user_id=u and status='blocked') then raise exception 'portal_blocked';end if;
 insert into client_private.client_photos(user_id,version,webp) values(u,p_token,b) on conflict(user_id) do update set version=excluded.version,webp=excluded.webp;
end $$;
create function public.client_photo_get() returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=client_private.check_identity();begin return(select jsonb_build_object('webp',encode(webp,'base64')) from client_private.client_photos where user_id=u);end $$;
create function public.client_photo_delete() returns void language plpgsql security definer set search_path='' as $$declare u uuid:=client_private.check_identity(true);begin
 perform 1 from client_private.finance_settings where id=true for update;
 update client_private.photo_jobs set done=true where user_id=u and not done;delete from client_private.client_photos where user_id=u;
end $$;
alter function public.client_admin_command(uuid,text,jsonb,uuid) rename to client_admin_command_v5;
revoke all on function public.client_admin_command_v5(uuid,text,jsonb,uuid) from public,anon,authenticated,service_role;
create function public.client_admin_command(p_actor uuid,p_command text,p_data jsonb,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare role text:=client_private.require_staff(p_actor,true);c client_private.kyc_cases;old client_private.admin_commands;result jsonb;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_command='client_kyc' and p_data->>'kyc'='verified' then raise exception 'portal_use_kyc_review';end if;
 if p_command='client_status' and p_data->>'status'='active' and not exists(select 1 from client_private.kyc_cases k where k.user_id=(p_data->>'id')::uuid and k.status='approved' and k.profile_context=client_private.kyc_context(k.user_id) and k.id=(select id from client_private.kyc_cases where user_id=k.user_id order by created_at desc,id desc limit 1)) then raise exception 'portal_kyc_documents_required';end if;
 if p_command is distinct from 'kyc_decide' then return public.client_admin_command_v5(p_actor,p_command,p_data,p_request_id);end if;
 if role<>'owner' then raise exception 'portal_staff_denied';end if;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>8000 or p_request_id is null then raise exception 'portal_invalid';end if;
 select * into old from client_private.admin_commands where admin_subject=p_actor and request_id=p_request_id;
 if found then if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;return old.result;end if;
 if exists(select 1 from jsonb_object_keys(p_data)k where k<>all(array['id','decision','response','reason','acknowledgement'])) or exists(select 1 from unnest(array['id','decision','response','reason','acknowledgement'])k where not p_data?k or jsonb_typeof(p_data->k)<>'string') then raise exception 'portal_invalid';end if;
 if p_data->>'decision' not in ('approved','rejected') or length(btrim(p_data->>'reason')) not between 3 and 500 or length(btrim(p_data->>'response')) not between 3 and 2000 or p_data->>'acknowledgement'<>'DOCUMENTS_VERIFIES_HORS_PLATEFORME' then raise exception 'portal_invalid';end if;
 select * into c from client_private.kyc_cases where id=(p_data->>'id')::uuid for update;
 if not found or c.status<>'pending_review' or c.id is distinct from (select id from client_private.kyc_cases where user_id=c.user_id order by created_at desc,id desc limit 1) then raise exception 'portal_not_pending';end if;
 if c.profile_context<>client_private.kyc_context(c.user_id) then raise exception 'portal_kyc_stale';end if;
 update client_private.kyc_cases set status=p_data->>'decision',reviewed_by=p_actor,reviewed_at=now(),response=p_data->>'response' where id=c.id;
 update client_private.profiles set kyc=case when p_data->>'decision'='approved' then 'verified' else 'rejected' end,status=case when status='blocked' then 'blocked' else 'pending' end where user_id=c.user_id;
 insert into client_private.admin_audit(admin_subject,action,entity_id,reason) values(p_actor,'kyc_decide',c.id,p_data->>'reason');
 result:=jsonb_build_object('id',c.id,'status',p_data->>'decision');insert into client_private.admin_commands values(p_actor,p_request_id,p_command,p_data,result,now());return result;
end $$;
alter function public.client_portal_snapshot() rename to client_portal_snapshot_v5;
revoke all on function public.client_portal_snapshot_v5() from public,anon,authenticated,service_role;
create function public.client_portal_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=client_private.check_identity();s jsonb:=public.client_portal_snapshot_v5();begin
 return s||jsonb_build_object('schema_version',6,'photo_version',(select version from client_private.client_photos where user_id=u),'kyc_cases',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'status',k.status,'created_at',k.created_at,'response',k.response,'profile_current',k.profile_context=client_private.kyc_context(u),'files',(select jsonb_agg(jsonb_build_object('kind',f->>'kind','name',f->>'name')) from jsonb_array_elements(k.files)f)) order by k.created_at desc,k.id desc) from client_private.kyc_cases k where k.user_id=u),'[]'));
end $$;
alter function public.client_admin_snapshot(uuid) rename to client_admin_snapshot_v5;
revoke all on function public.client_admin_snapshot_v5(uuid) from public,anon,authenticated,service_role;
create function public.client_admin_snapshot(p_actor uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare s jsonb:=public.client_admin_snapshot_v5(p_actor);begin
 return s||jsonb_build_object('schema_version',6,'kyc_cases',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'user_id',k.user_id,'client_name',p.name,'status',k.status,'created_at',k.created_at,'response',k.response,'profile_current',k.profile_context=client_private.kyc_context(k.user_id),'files',(select jsonb_agg(jsonb_build_object('kind',f->>'kind','name',f->>'name')) from jsonb_array_elements(k.files)f)) order by k.created_at desc,k.id desc) from client_private.kyc_cases k join client_private.profiles p on p.user_id=k.user_id),'[]'),
 'documents',(s->'documents')||coalesce((select jsonb_agg(jsonb_build_object('id',k.id::text||'-'||(f->>'kind'),'file_name',f->>'name')) from client_private.kyc_cases k cross join lateral jsonb_array_elements(k.files)f where k.provider_id is not null),'[]'));
end $$;
create or replace function public.client_portal_capabilities() returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('schema_version',6)$$;
do $$declare t text;begin foreach t in array array['kyc_cases','client_photos','photo_jobs'] loop execute format('alter table client_private.%I enable row level security',t);execute format('revoke all on client_private.%I from public,anon,authenticated,service_role',t);end loop;end $$;
revoke all on all functions in schema client_private from public,anon,authenticated,service_role;
revoke all on function public.client_kyc_prepare(uuid,jsonb),public.client_photo_prepare(),public.client_photo_get(),public.client_photo_delete(),public.client_portal_snapshot() from public,anon;
grant execute on function public.client_kyc_prepare(uuid,jsonb),public.client_photo_prepare(),public.client_photo_get(),public.client_photo_delete(),public.client_portal_snapshot() to authenticated;
revoke all on function public.client_kyc_finish(uuid,uuid,text,text),public.client_photo_finish(uuid,text),public.client_admin_command(uuid,text,jsonb,uuid),public.client_admin_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.client_kyc_finish(uuid,uuid,text,text),public.client_photo_finish(uuid,text),public.client_admin_command(uuid,text,jsonb,uuid),public.client_admin_snapshot(uuid) to service_role;
commit;
