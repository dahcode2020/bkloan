-- CLIENT project, after 002 + 003. No payment-card issuance, PAN/CVV, email credentials or file binaries.
begin;
create table client_private.card_records(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references client_private.profiles(user_id),cardholder text not null,
 issuer text not null check(length(btrim(issuer)) between 2 and 100 and issuer !~ '[0-9][0-9 -]{10,}[0-9]'),
 mode text not null check(mode in ('internal_record','existing_reference')),last4 text not null check(last4~'^[0-9]{4}$'),
 expiry_month text not null check(expiry_month~'^(0[1-9]|1[0-2])$'),expiry_year text not null check(expiry_year~'^20[0-9]{2}$'),
 currency text not null check(currency in ('EUR','CHF','USD','CAD','GBP')),status text not null default 'recorded' check(status in ('recorded','suspended','archived')),
 created_at timestamptz not null default now()
);
create table client_private.credit_decisions(
 request_id uuid primary key references client_private.requests(id),requested_minor bigint not null,approved_minor bigint check(approved_minor between 1 and 1000000000000),currency text not null,
 decision text not null check(decision in ('approved','rejected')),response text not null check(length(btrim(response)) between 3 and 4000),admin_subject uuid not null,created_at timestamptz not null default now(),
 check((decision='approved' and approved_minor is not null) or (decision='rejected' and approved_minor is null))
);
create trigger decisions_immutable before update or delete on client_private.credit_decisions for each row execute function client_private.immutable();
create table client_private.notification_policies(event text primary key,in_app boolean not null default true,email boolean not null default false);
insert into client_private.notification_policies(event) values ('welcome'),('profile_changed'),('kyc_status'),('account_status'),('deposit_requested'),('deposit_approved'),('deposit_rejected'),('withdrawal_posted'),('transfer_posted'),('operation_reversed'),('external_credit'),('request_submitted'),('request_processed'),('request_rejected'),('request_cancelled'),('credit_requested'),('credit_decision'),('card_assigned'),('card_updated'),('notice_published'),('fee_notice'),('message_received'),('document_accepted'),('document_failed'),('general');
alter table client_private.notifications add column event text not null default 'general' references client_private.notification_policies(event),add column show_in_app boolean not null default true;
create table client_private.email_outbox(
 id uuid primary key default gen_random_uuid(),notification_id uuid not null unique references client_private.notifications(id),user_id uuid not null references client_private.profiles(user_id),event text not null references client_private.notification_policies(event),
 status text not null default 'queued' check(status in ('queued','processing','accepted','failed','skipped')),attempts int not null default 0,lease uuid,locked_at timestamptz,next_attempt timestamptz not null default now(),first_attempt timestamptz,recipient text,provider_id text,error_code text,created_at timestamptz not null default now()
);
create index outbox_pending on client_private.email_outbox(next_attempt) where status in ('queued','processing');
create table client_private.document_mail(
 id uuid primary key,user_id uuid not null references client_private.profiles(user_id),file_name text not null check(length(file_name) between 5 and 120 and file_name !~ E'[\\\\/\r\n]' and file_name~*'\.(pdf|png|jpe?g)$'),
 sha256 text not null check(sha256~'^[0-9a-f]{64}$'),mime text not null check(mime in ('application/pdf','image/png','image/jpeg')),size_bytes int not null check(size_bytes between 1 and 3145728),
 status text not null default 'processing' check(status in ('processing','accepted','failed','uncertain','rejected')),lease uuid not null default gen_random_uuid(),attempts int not null default 1,locked_at timestamptz not null default now(),provider_id text,created_at timestamptz not null default now()
);
-- Sensitive email envelopes and document metadata never appear in client/admin public data adapters.
create function client_private.route_notification() returns trigger language plpgsql set search_path='' as $$
declare policy client_private.notification_policies;begin
 -- These legacy generic rows are replaced by precise transactional source triggers below.
 if new.title in ('Opération interne comptabilisée','Nouvelle notice distincte','Demande enregistrée') and new.event='general' then return null;end if;
 if new.event='general' then
  new.event:=case new.title when 'Dépôt en attente de décision' then 'deposit_requested' when 'État de votre compte modifié' then 'account_status' when 'Compte interne bloqué' then 'account_status' else 'general' end;
 end if;
 select * into policy from client_private.notification_policies where event=new.event;
 if not found then raise exception 'portal_invalid_event';end if;new.show_in_app:=policy.in_app;return new;
end $$;
create trigger route_notification before insert on client_private.notifications for each row execute function client_private.route_notification();
create function client_private.queue_notification_email() returns trigger language plpgsql set search_path='' as $$begin
 if (select email from client_private.notification_policies where event=new.event) then insert into client_private.email_outbox(notification_id,user_id,event) values(new.id,new.user_id,new.event);end if;return new;
end $$;
create trigger queue_notification_email after insert on client_private.notifications for each row execute function client_private.queue_notification_email();
create function client_private.transaction_notice() returns trigger language plpgsql set search_path='' as $$
declare cat text;e text;u uuid;begin
 select category into cat from client_private.operations where id=new.operation_id;select user_id into u from client_private.accounts where id=new.account_id;
 e:=case cat when 'deposit' then 'deposit_approved' when 'withdrawal' then 'withdrawal_posted' when 'transfer' then 'transfer_posted' when 'admin_transfer' then 'transfer_posted' when 'reversal' then 'operation_reversed' when 'external_credit' then 'external_credit' else 'general' end;
 insert into client_private.notifications(user_id,title,body,event) values(u,'Mouvement interne comptabilisé',new.reference||'. Référence '||new.operation_id::text||'. Écriture interne, pas une preuve de paiement bancaire.',e);return new;
end $$;
create trigger transaction_notice after insert on client_private.transactions for each row execute function client_private.transaction_notice();
create function client_private.request_created_notice() returns trigger language plpgsql set search_path='' as $$begin
 if new.kind<>'deposit' then insert into client_private.notifications(user_id,title,body,event) values(new.user_id,'Demande privée enregistrée','Votre dossier est enregistré. Référence : '||new.id::text||'. Aucun financement ni paiement automatique.',case when new.kind='loan' then 'credit_requested' else 'request_submitted' end);end if;return new;
end $$;
create trigger request_created_notice after insert on client_private.requests for each row execute function client_private.request_created_notice();
create or replace function client_private.request_status_notice() returns trigger language plpgsql security definer set search_path='' as $$declare e text;begin
 if new.status<>old.status and not(new.kind='deposit' and new.status='completed') then
  e:=case when new.status='cancelled' then 'request_cancelled' when new.kind='loan' then 'credit_decision' when new.kind='deposit' and new.status='rejected' then 'deposit_rejected' when new.status='rejected' then 'request_rejected' else 'request_processed' end;
  insert into client_private.notifications(user_id,title,body,event) values(new.user_id,'Mise à jour de votre demande','Dossier '||new.id::text||' : '||new.status||'. Consultez votre espace privé. Ce message ne prouve aucun paiement bancaire.',e);
 end if;return new;
end $$;
create function client_private.notice_created() returns trigger language plpgsql set search_path='' as $$declare u uuid;begin
 select user_id into u from client_private.requests where id=new.request_id;
 insert into client_private.notifications(user_id,title,body,event) values(u,case when new.kind='fee' then 'Notice de frais proposés' else 'Nouvelle notice privée' end,new.title||'. Consultez votre espace. Aucun débit automatique ni paiement requis pour débloquer des fonds.',case when new.kind='fee' then 'fee_notice' else 'notice_published' end);return new;
end $$;
create trigger notice_created after insert on client_private.request_notices for each row execute function client_private.notice_created();
create function client_private.message_created() returns trigger language plpgsql set search_path='' as $$declare u uuid;begin
 select user_id into u from client_private.requests where id=new.request_id;insert into client_private.notifications(user_id,title,body,event) values(u,'Réponse de votre équipe','Une réponse privée est disponible dans la messagerie.','message_received');return new;
end $$;
create trigger message_created after insert on client_private.messages for each row execute function client_private.message_created();
create function client_private.profile_notice() returns trigger language plpgsql set search_path='' as $$begin
 if tg_op='INSERT' then insert into client_private.notifications(user_id,title,body,event) values(new.user_id,'Votre profil interne est créé','Vos comptes de gestion commencent à zéro et restent restreints avant activation.','welcome');
 else
  if new.kyc<>old.kyc then insert into client_private.notifications(user_id,title,body,event) values(new.user_id,'Contrôle manuel d’identité mis à jour','Consultez le statut dans votre profil.','kyc_status');end if;
  if new.status<>old.status then insert into client_private.notifications(user_id,title,body,event) values(new.user_id,'État de votre profil modifié','Consultez les restrictions ou l’activation dans votre espace.','account_status');end if;
  if new.name<>old.name or new.address<>old.address or new.phone<>old.phone then insert into client_private.notifications(user_id,title,body,event) values(new.user_id,'Coordonnées de profil mises à jour','Consultez vos informations personnelles et leur statut de contrôle.','profile_changed');end if;
 end if;return new;
end $$;
create trigger profile_notice after insert or update on client_private.profiles for each row execute function client_private.profile_notice();
create function client_private.card_notice() returns trigger language plpgsql set search_path='' as $$begin
 insert into client_private.notifications(user_id,title,body,event) values(new.user_id,'Fiche carte interne mise à jour','Une référence masquée est disponible dans Cartes. Aucune carte bancaire n’est émise, activée ou bloquée par cette fiche.',case when tg_op='INSERT' then 'card_assigned' else 'card_updated' end);return new;
end $$;
create trigger card_notice after insert or update on client_private.card_records for each row execute function client_private.card_notice();
alter function public.client_admin_command(uuid,text,jsonb,uuid) rename to client_admin_command_v3;
revoke all on function public.client_admin_command_v3(uuid,text,jsonb,uuid) from public,anon,authenticated,service_role;
create function public.client_admin_command(p_actor uuid,p_command text,p_data jsonb,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare role text:=client_private.require_staff(p_actor,true);allowed text[];old client_private.admin_commands;r client_private.requests;p client_private.profiles;ident uuid:=gen_random_uuid();n bigint;reason text;result jsonb;
begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>10000 or p_request_id is null then raise exception 'portal_invalid';end if;
 select * into old from client_private.admin_commands where admin_subject=p_actor and request_id=p_request_id;
 if found then if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;return old.result;end if;
 -- No generic completion may bypass the structured credit decision.
 if p_command in ('request_process','request_reject') and exists(select 1 from client_private.requests where id=(p_data->>'id')::uuid and kind='loan') then raise exception 'portal_use_credit_menu';end if;
 if p_command not in ('card_create','card_status','credit_decide','notification_policy') then return public.client_admin_command_v3(p_actor,p_command,p_data,p_request_id);end if;
 reason:=p_data->>'reason';if length(coalesce(btrim(reason),'')) not between 3 and 500 then raise exception 'portal_invalid';end if;
 case p_command when 'card_create' then allowed:=array['reason','user_id','issuer','mode','last4','expiry_month','expiry_year','currency'];when 'card_status' then allowed:=array['reason','id','status'];when 'credit_decide' then allowed:=array['reason','id','decision','approved_minor','response'];when 'notification_policy' then allowed:=array['reason','event','in_app','email'];end case;
 if exists(select 1 from jsonb_object_keys(p_data) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_data?k or jsonb_typeof(p_data->k)<>'string') then raise exception 'portal_invalid';end if;
 if p_command='card_create' then
  select * into p from client_private.profiles where user_id=(p_data->>'user_id')::uuid;
  if not found then raise exception 'portal_account_invalid';end if;
  insert into client_private.card_records(id,user_id,cardholder,issuer,mode,last4,expiry_month,expiry_year,currency) values(ident,p.user_id,p.name,p_data->>'issuer',p_data->>'mode',p_data->>'last4',p_data->>'expiry_month',p_data->>'expiry_year',p_data->>'currency');
 elsif p_command='card_status' then
  if p_data->>'status' not in ('recorded','suspended','archived') then raise exception 'portal_invalid';end if;
  ident:=(p_data->>'id')::uuid;update client_private.card_records set status=p_data->>'status' where id=ident and status<>'archived';if not found then raise exception 'portal_not_pending';end if;
 elsif p_command='credit_decide' then
  select * into r from client_private.requests where id=(p_data->>'id')::uuid for update;
  if not found or r.kind<>'loan' or r.status<>'pending' then raise exception 'portal_not_pending';end if;
  if p_data->>'decision' not in ('approved','rejected') or length(coalesce(btrim(p_data->>'response'),'')) not between 3 and 4000 then raise exception 'portal_invalid';end if;
  if p_data->>'decision'='approved' then
   if (p_data->>'approved_minor')!~'^[1-9][0-9]{0,12}$' then raise exception 'portal_invalid';end if;n:=(p_data->>'approved_minor')::bigint;if n>1000000000000 then raise exception 'portal_invalid';end if;
   if not exists(select 1 from client_private.profiles cp join auth.users au on au.id=cp.user_id where cp.user_id=r.user_id and cp.status='active' and cp.kyc='verified' and au.email_confirmed_at is not null) then raise exception 'portal_kyc_required';end if;
  elsif p_data->>'approved_minor'<>'' then raise exception 'portal_invalid';end if;
  ident:=r.id;
  insert into client_private.credit_decisions(request_id,requested_minor,approved_minor,currency,decision,response,admin_subject) values(r.id,r.amount_minor,n,r.currency,p_data->>'decision',p_data->>'response',p_actor);
  update client_private.requests set status=case when p_data->>'decision'='approved' then 'completed' else 'rejected' end where id=r.id;
  insert into client_private.messages(request_id,body) values(r.id,p_data->>'response');
 elsif p_command='notification_policy' then
  if role<>'owner' then raise exception 'portal_staff_denied';end if;
  if p_data->>'in_app' not in ('true','false') or p_data->>'email' not in ('true','false') then raise exception 'portal_invalid';end if;
  update client_private.notification_policies set in_app=(p_data->>'in_app')::boolean,email=(p_data->>'email')::boolean where event=p_data->>'event';if not found then raise exception 'portal_invalid_event';end if;
 end if;
 result:=jsonb_build_object('id',ident,'status','recorded');insert into client_private.admin_commands values(p_actor,p_request_id,p_command,p_data,result,now());insert into client_private.admin_audit(admin_subject,action,entity_id,reason) values(p_actor,p_command,ident,reason);return result;
end $$;
alter function public.client_admin_snapshot(uuid) rename to client_admin_snapshot_v3;
revoke all on function public.client_admin_snapshot_v3(uuid) from public,anon,authenticated,service_role;
create function public.client_admin_snapshot(p_actor uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare s jsonb:=public.client_admin_snapshot_v3(p_actor);begin
 return s||jsonb_build_object('schema_version',4,
 'cards',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('client_name',p.name) order by c.created_at desc,c.id) from client_private.card_records c join client_private.profiles p on p.user_id=c.user_id),'[]'),
 'credit_decisions',coalesce((select jsonb_agg(to_jsonb(d)-'admin_subject'||jsonb_build_object('requested_minor',d.requested_minor::text,'approved_minor',d.approved_minor::text)) from client_private.credit_decisions d),'[]'),
 'notification_policies',(select jsonb_agg(to_jsonb(p) order by p.event) from client_private.notification_policies p),
 'deliveries',coalesce((select jsonb_agg(to_jsonb(t)) from (select id,event,status,attempts,created_at from client_private.email_outbox order by created_at desc limit 100)t),'[]'),
 'documents',coalesce((select jsonb_agg(jsonb_build_object('id',id,'file_name',file_name) order by created_at desc,id) from client_private.document_mail where status='accepted'),'[]'));
end $$;
alter function public.client_portal_snapshot() rename to client_portal_snapshot_v3;
revoke all on function public.client_portal_snapshot_v3() from public,anon,authenticated,service_role;
create function public.client_portal_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=client_private.check_identity();s jsonb:=public.client_portal_snapshot_v3();begin
 return s||jsonb_build_object('schema_version',4,
 'notifications',coalesce((select jsonb_agg(to_jsonb(n)-'user_id' order by n.created_at desc) from client_private.notifications n where n.user_id=u and n.show_in_app),'[]'),
 'cards',coalesce((select jsonb_agg(to_jsonb(c)-'user_id' order by c.created_at desc) from client_private.card_records c where c.user_id=u),'[]'),
 'credit_decisions',coalesce((select jsonb_agg(to_jsonb(d)-'admin_subject'||jsonb_build_object('requested_minor',d.requested_minor::text,'approved_minor',d.approved_minor::text)) from client_private.credit_decisions d join client_private.requests r on r.id=d.request_id where r.user_id=u),'[]'),
 'documents',coalesce((select jsonb_agg(jsonb_build_object('id',id,'file_name',file_name,'status',status,'created_at',created_at) order by created_at desc) from client_private.document_mail where user_id=u),'[]'));
end $$;
create or replace function public.client_portal_capabilities() returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('schema_version',4)$$;
create function public.client_email_claim(p_limit int default 5) returns jsonb language plpgsql security definer set search_path='' as $$
declare q client_private.email_outbox;mail text;result jsonb:='[]';begin
 for q in select * from client_private.email_outbox where (status='queued' and next_attempt<=now()) or (status='processing' and locked_at<now()-interval '10 minutes') order by created_at,id limit greatest(1,least(coalesce(p_limit,5),5)) for update skip locked loop
  if not (select email from client_private.notification_policies where event=q.event) then update client_private.email_outbox set status='skipped',error_code='policy_disabled' where id=q.id;continue;end if;
  if q.created_at<now()-interval '20 hours' or q.attempts>=3 or (q.first_attempt is not null and q.first_attempt<now()-interval '20 hours') then update client_private.email_outbox set status='failed',error_code='review_required' where id=q.id;continue;end if;
  select email into mail from auth.users where id=q.user_id and email_confirmed_at is not null;
  if mail is null then update client_private.email_outbox set status='skipped',error_code='email_unconfirmed' where id=q.id;continue;end if;
  q.lease:=gen_random_uuid();update client_private.email_outbox set status='processing',attempts=attempts+1,lease=q.lease,locked_at=now(),first_attempt=coalesce(first_attempt,now()),recipient=coalesce(recipient,mail) where id=q.id;
  result:=result||jsonb_build_array(jsonb_build_object('id',q.id,'lease',q.lease,'event',q.event,'recipient',coalesce(q.recipient,mail)));
 end loop;return result;
end $$;
create function public.client_email_finish(p_id uuid,p_lease uuid,p_status text,p_provider_id text default null,p_error text default null) returns void language plpgsql security definer set search_path='' as $$begin
 if p_status not in ('accepted','retry','failed') or length(coalesce(p_provider_id,''))>120 or length(coalesce(p_error,''))>50 or (p_status='accepted' and coalesce(p_provider_id,'')='') then raise exception 'portal_invalid';end if;
 update client_private.email_outbox set status=case when p_status='retry' and attempts<3 then 'queued' when p_status='retry' then 'failed' else p_status end,provider_id=p_provider_id,error_code=p_error,next_attempt=now()+interval '5 minutes',lease=null where id=p_id and lease=p_lease and status='processing';
 if not found then raise exception 'portal_stale_lease';end if;
end $$;
create function public.client_document_prepare(p_id uuid,p_name text,p_sha256 text,p_mime text,p_size int) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity(true);d client_private.document_mail;token uuid:=gen_random_uuid();begin
 perform 1 from client_private.finance_settings where id=true for update;
 if not exists(select 1 from client_private.profiles where user_id=u and status='active') then raise exception 'portal_blocked';end if;
 if p_id is null then raise exception 'portal_invalid';end if;
 select * into d from client_private.document_mail where id=p_id for update;
 if found then
  if d.user_id<>u then raise exception 'portal_access_denied';end if;
  if d.file_name<>p_name or d.sha256<>p_sha256 or d.mime<>p_mime or d.size_bytes<>p_size then raise exception 'portal_idempotency_conflict';end if;
  if d.status='accepted' then return jsonb_build_object('allowed',false,'status','accepted');end if;
  if d.status='rejected' or d.attempts>=3 or d.created_at<now()-interval '20 hours' then raise exception 'portal_document_review';end if;
  if d.status='processing' and d.locked_at>now()-interval '10 minutes' then return jsonb_build_object('allowed',false,'status','processing');end if;
  update client_private.document_mail set lease=token,status='processing',attempts=attempts+1,locked_at=now() where id=p_id;
 else
  if (select count(*) from client_private.document_mail where user_id=u and created_at>now()-interval '1 day')>=10 then raise exception 'portal_rate_limit';end if;
  insert into client_private.document_mail(id,user_id,file_name,sha256,mime,size_bytes,lease) values(p_id,u,p_name,p_sha256,p_mime,p_size,token);
 end if;return jsonb_build_object('allowed',true,'lease',token,'status','processing');
end $$;
create function public.client_document_finish(p_id uuid,p_lease uuid,p_status text,p_provider_id text default null) returns void language plpgsql security definer set search_path='' as $$declare u uuid;begin
 if p_status not in ('accepted','failed','uncertain','rejected') or length(coalesce(p_provider_id,''))>120 or (p_status='accepted' and coalesce(p_provider_id,'')='') then raise exception 'portal_invalid';end if;
 update client_private.document_mail set status=p_status,provider_id=p_provider_id where id=p_id and lease=p_lease and status='processing' returning user_id into u;
 if u is null then raise exception 'portal_stale_lease';end if;
 insert into client_private.notifications(user_id,title,body,event) values(u,case when p_status='accepted' then 'Document accepté par le service email' else 'Transmission du document non confirmée' end,case when p_status='accepted' then 'L’email de document a été accepté par Resend. Cela ne confirme ni la livraison ni la lecture. Aucun fichier n’est conservé sur la plateforme.' else 'Consultez le statut de transmission. Vérifiez avant de réessayer, surtout en cas de résultat incertain.' end,case when p_status='accepted' then 'document_accepted' else 'document_failed' end);
end $$;
do $$declare t text;begin foreach t in array array['card_records','credit_decisions','notification_policies','email_outbox','document_mail'] loop
 execute format('alter table client_private.%I enable row level security',t);execute format('revoke all on client_private.%I from public,anon,authenticated,service_role',t);
end loop;end $$;
revoke all on all functions in schema client_private from public,anon,authenticated,service_role;
revoke all on function public.client_admin_snapshot(uuid),public.client_admin_command(uuid,text,jsonb,uuid),public.client_email_claim(int),public.client_email_finish(uuid,uuid,text,text,text),public.client_document_finish(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.client_admin_snapshot(uuid),public.client_admin_command(uuid,text,jsonb,uuid),public.client_email_claim(int),public.client_email_finish(uuid,uuid,text,text,text),public.client_document_finish(uuid,uuid,text,text) to service_role;
revoke all on function public.client_portal_snapshot(),public.client_document_prepare(uuid,text,text,text,int) from public,anon;
grant execute on function public.client_portal_snapshot(),public.client_document_prepare(uuid,text,text,text,int) to authenticated;
commit;
