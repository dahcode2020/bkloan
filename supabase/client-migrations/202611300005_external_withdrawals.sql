-- CLIENT only, after 002/003/004. External withdrawal instructions, NOT bank execution.
begin;
create function client_private.valid_external_iban(v text) returns boolean language plpgsql immutable set search_path='' as $$
declare lengths constant jsonb:='{"AL":28,"AD":24,"AT":20,"AZ":28,"BH":22,"BE":16,"BA":20,"BR":29,"BG":22,"CR":22,"HR":21,"CY":28,"CZ":24,"DK":18,"DO":28,"TL":23,"EE":20,"FO":18,"FI":18,"FR":27,"GE":22,"DE":22,"GI":23,"GR":27,"GL":18,"GT":28,"HU":28,"IS":26,"IQ":23,"IE":22,"IL":23,"IT":27,"JO":30,"KZ":20,"XK":20,"KW":30,"LV":21,"LB":28,"LI":21,"LT":20,"LU":20,"MT":31,"MR":27,"MU":30,"MD":24,"MC":27,"ME":22,"NL":18,"MK":19,"NO":15,"PK":24,"PS":29,"PL":28,"PT":25,"QA":29,"RO":24,"LC":32,"SM":27,"ST":25,"SA":24,"RS":22,"SC":31,"SK":24,"SI":19,"ES":24,"SE":24,"CH":21,"TN":24,"TR":26,"UA":29,"AE":23,"GB":22,"VA":22,"VG":24,"SV":28,"BI":27,"DJ":27,"EG":29,"RU":33,"SD":18,"SO":23,"NI":28,"MN":20,"FK":18,"OM":23,"HN":28,"YE":30}';c text;digits text;remainder int:=0;i int;begin
 if v is null or length(v) is distinct from (lengths->>substring(v,1,2))::int or v !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$' or substring(v,3,2)='00' then return false;end if;
 for c in select regexp_split_to_table(substring(v,5)||substring(v,1,4),'') loop
  digits:=case when c~'^[A-Z]$' then (ascii(c)-55)::text else c end;
  for i in 1..length(digits) loop remainder:=(remainder*10+substring(digits,i,1)::int)%97;end loop;
 end loop;return remainder=1;
end $$;
alter function public.client_portal_command(text,jsonb,uuid) rename to client_portal_command_v4;
revoke all on function public.client_portal_command_v4(text,jsonb,uuid) from public,anon,authenticated,service_role;
create function public.client_portal_command(p_command text,p_data jsonb,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=client_private.check_identity();p client_private.profiles;a client_private.accounts;old client_private.commands;n bigint;remaining bigint;ident uuid:=gen_random_uuid();result jsonb;k text;
 allowed text[]:=array['account_id','amount_minor','reference','name','address','email','phone','iban','bic','bank_name','bank_address'];begin
 if p_command is distinct from 'withdrawal' then return public.client_portal_command_v4(p_command,p_data,p_request_id);end if;
 perform 1 from client_private.finance_settings where id=true for update;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>8000 or p_request_id is null then raise exception 'portal_invalid';end if;
 select * into old from client_private.commands where user_id=u and request_id=p_request_id;
 if found then if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;return old.result;end if;
 perform client_private.check_identity(true);
 select * into p from client_private.profiles where user_id=u for update;
 if p.status<>'active' then raise exception 'portal_blocked';end if;
 if p.kyc<>'verified' then raise exception 'portal_kyc_required';end if;
 if (select count(*) from client_private.commands where user_id=u and created_at>now()-interval '1 hour')>=30 then raise exception 'portal_rate_limit';end if;
 if exists(select 1 from jsonb_object_keys(p_data) key where not key=any(allowed)) or exists(select 1 from unnest(allowed) key where not p_data?key or jsonb_typeof(p_data->key)<>'string') then raise exception 'portal_invalid';end if;
 if (p_data->>'amount_minor')!~'^[1-9][0-9]{0,12}$' then raise exception 'portal_invalid';end if;n:=(p_data->>'amount_minor')::bigint;if n>1000000000000 then raise exception 'portal_invalid';end if;
 foreach k in array array['name','bank_name'] loop if length(btrim(p_data->>k)) not between 2 and 150 then raise exception 'portal_invalid';end if;end loop;
 foreach k in array array['address','bank_address'] loop if length(btrim(p_data->>k)) not between 5 and 500 then raise exception 'portal_invalid';end if;end loop;
 foreach k in array allowed loop if (p_data->>k)~'[[:cntrl:]]' then raise exception 'portal_invalid';end if;end loop;
 if length(btrim(p_data->>'reference')) not between 3 and 160 or length(p_data->>'email')>254 or (p_data->>'email')!~'^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or (p_data->>'phone')!~'^\+?[0-9 ()-]{6,30}$' or not client_private.valid_external_iban(p_data->>'iban') or (p_data->>'bic')!~'^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$' then raise exception 'portal_invalid';end if;
 select * into a from client_private.accounts where id=(p_data->>'account_id')::uuid and user_id=u and status='active' for update;
 if not found or exists(select 1 from client_private.requests where account_id=a.id and kind='account_close' and status='pending') then raise exception 'portal_account_invalid';end if;
 remaining:=client_private.balance(a.id)-client_private.reserved(a.id)-n;if remaining<0 then raise exception 'portal_insufficient_balance';end if;
 insert into client_private.requests(id,user_id,kind,account_id,amount_minor,currency,data) values(ident,u,'withdrawal',a.id,n,a.currency,p_data||jsonb_build_object('withdrawal_mode','external_bank','remaining_minor',remaining::text));
 result:=jsonb_build_object('id',ident,'status','pending','remaining_minor',remaining::text);
 insert into client_private.commands(user_id,request_id,command,data,result) values(u,p_request_id,p_command,p_data,result);return result;
end $$;
-- A generic completion cannot claim a bank payment. Separate, explicit manual reconciliation.
alter function public.client_admin_command(uuid,text,jsonb,uuid) rename to client_admin_command_v4;
revoke all on function public.client_admin_command_v4(uuid,text,jsonb,uuid) from public,anon,authenticated,service_role;
create function public.client_admin_command(p_actor uuid,p_command text,p_data jsonb,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare staff_role text:=client_private.require_staff(p_actor,true);old client_private.admin_commands;r client_private.requests;a client_private.accounts;p client_private.profiles;op uuid;result jsonb;
 allowed text[]:=array['id','response','reason','bank_reference','acknowledgement'];begin
 perform 1 from client_private.finance_settings where id=true for update;
 if p_command='request_process' and exists(select 1 from client_private.requests where id=(p_data->>'id')::uuid and kind='withdrawal') then raise exception 'portal_external_withdrawal_review';end if;
 if p_command is distinct from 'withdrawal_record' then return public.client_admin_command_v4(p_actor,p_command,p_data,p_request_id);end if;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>8000 or p_request_id is null then raise exception 'portal_invalid';end if;
 select * into old from client_private.admin_commands where admin_subject=p_actor and request_id=p_request_id;
 if found then if old.command<>p_command or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;return old.result;end if;
 if exists(select 1 from jsonb_object_keys(p_data) key where not key=any(allowed)) or exists(select 1 from unnest(allowed) key where not p_data?key or jsonb_typeof(p_data->key)<>'string') then raise exception 'portal_invalid';end if;
 if length(btrim(p_data->>'reason')) not between 3 and 500 or length(btrim(p_data->>'response')) not between 3 and 4000 or length(btrim(p_data->>'bank_reference')) not between 3 and 160 or p_data->>'acknowledgement'<>'PAIEMENT_EXTERNE_VERIFIE' then raise exception 'portal_invalid';end if;
 select * into r from client_private.requests where id=(p_data->>'id')::uuid for update;
 if not found or r.kind<>'withdrawal' or r.status<>'pending' or r.data->>'withdrawal_mode' is distinct from 'external_bank' then raise exception 'portal_not_pending';end if;
 select * into p from client_private.profiles where user_id=r.user_id for update;
 if p.status<>'active' or p.kyc<>'verified' then raise exception 'portal_kyc_required';end if;
 select * into a from client_private.accounts where id=r.account_id and user_id=r.user_id and status='active' for update;
 if not found then raise exception 'portal_account_invalid';end if;
 -- Release only this reservation before posting; all changes roll back together on failure.
 update client_private.requests set status='completed' where id=r.id;
 op:=client_private.post('external_withdrawal','client',a.id,'external',null,r.amount_minor,r.currency,r.data->>'reference','Retrait extérieur consigné manuellement, sans ordre bancaire émis par la plateforme',null,p_actor,jsonb_build_object('origin','manual_unverified','request_id',r.id,'bank_reference',p_data->>'bank_reference'));
 insert into client_private.messages(request_id,body) values(r.id,p_data->>'response');
 result:=jsonb_build_object('id',r.id,'operation_id',op,'status','recorded');
 insert into client_private.admin_commands values(p_actor,p_request_id,p_command,p_data,result,now());
 insert into client_private.admin_audit(admin_subject,action,entity_id,reason) values(p_actor,p_command,r.id,p_data->>'reason');return result;
end $$;
-- Preserve all history and channels; newly posted external withdrawals use the withdrawal alert.
create or replace function client_private.transaction_notice() returns trigger language plpgsql set search_path='' as $$
declare cat text;e text;u uuid;begin
 select category into cat from client_private.operations where id=new.operation_id;select user_id into u from client_private.accounts where id=new.account_id;
 e:=case cat when 'deposit' then 'deposit_approved' when 'withdrawal' then 'withdrawal_posted' when 'external_withdrawal' then 'withdrawal_posted' when 'transfer' then 'transfer_posted' when 'admin_transfer' then 'transfer_posted' when 'reversal' then 'operation_reversed' when 'external_credit' then 'external_credit' else 'general' end;
 insert into client_private.notifications(user_id,title,body,event) values(u,'Mouvement consigné au registre',new.reference||'. Référence '||new.operation_id::text||'. Écriture de gestion, pas une preuve de paiement bancaire.',e);return new;
end $$;
alter function public.client_portal_snapshot() rename to client_portal_snapshot_v4;
revoke all on function public.client_portal_snapshot_v4() from public,anon,authenticated,service_role;
create function public.client_portal_snapshot() returns jsonb language sql security definer set search_path='' as $$select public.client_portal_snapshot_v4()||jsonb_build_object('schema_version',5)$$;
alter function public.client_admin_snapshot(uuid) rename to client_admin_snapshot_v4;
revoke all on function public.client_admin_snapshot_v4(uuid) from public,anon,authenticated,service_role;
create function public.client_admin_snapshot(p_actor uuid) returns jsonb language sql security definer set search_path='' as $$select public.client_admin_snapshot_v4(p_actor)||jsonb_build_object('schema_version',5)$$;
create or replace function public.client_portal_capabilities() returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('schema_version',5)$$;
revoke all on function client_private.valid_external_iban(text) from public,anon,authenticated,service_role;
revoke all on function public.client_portal_command(text,jsonb,uuid),public.client_portal_snapshot() from public,anon;
grant execute on function public.client_portal_command(text,jsonb,uuid),public.client_portal_snapshot() to authenticated;
revoke all on function public.client_admin_command(uuid,text,jsonb,uuid),public.client_admin_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.client_admin_command(uuid,text,jsonb,uuid),public.client_admin_snapshot(uuid) to service_role;
commit;
