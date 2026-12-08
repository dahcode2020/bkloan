-- CLIENT project only, after 002–010. Preserve historical case types and statuses.
-- New submissions require a separate set of kinds; do not relabel old evidence.
begin;
create or replace function public.client_kyc_prepare(p_id uuid,p_files jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity(true);c client_private.kyc_cases;latest client_private.kyc_cases;token uuid:=gen_random_uuid();f jsonb;total int:=0;begin
 perform 1 from client_private.finance_settings where id=true for update;
 if exists(select 1 from client_private.profiles where user_id=u and status='blocked') then raise exception 'portal_blocked';end if;
 if p_id is null or p_files is null or jsonb_typeof(p_files) is distinct from 'array' or jsonb_array_length(p_files)<>3 or octet_length(p_files::text)>5000 then raise exception 'portal_invalid';end if;
 if (select count(distinct x->>'kind') from jsonb_array_elements(p_files)x where x->>'kind' in ('identity','proof_of_address','partnership_agreement'))<>3 or (select count(distinct x->>'sha256') from jsonb_array_elements(p_files)x)<>3 then raise exception 'portal_kyc_documents';end if;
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
commit;
