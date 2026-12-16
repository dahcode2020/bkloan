-- CLIENT project, after 002–010. Optional v9 capability, no payment processor or full card data.
begin;
alter table client_private.card_records add column source text not null default 'admin' check(source in ('admin','client'));

create function public.client_card_associate(p_data jsonb,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=client_private.check_identity(true);p client_private.profiles;old client_private.commands;
 allowed text[]:=array['issuer','last4','expiry_month','expiry_year','currency'];
 ident uuid:=gen_random_uuid();result jsonb;issuer_name text;expiry date;
begin
 if p_request_id is null or p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>1000 then raise exception 'portal_invalid';end if;
 if exists(select 1 from jsonb_object_keys(p_data) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_data?k or jsonb_typeof(p_data->k) is distinct from 'string') then raise exception 'portal_invalid';end if;
 -- The authenticated subject alone determines ownership and the recorded cardholder.
 -- This lock serializes duplicate/rate-limit checks and associations for this client.
 select * into p from client_private.profiles where user_id=u for update;
 if p.status<>'active' then raise exception 'portal_blocked';end if;
 if p.kyc<>'verified' then raise exception 'portal_kyc_required';end if;
 select * into old from client_private.commands where user_id=u and request_id=p_request_id;
 if found then
  if old.command<>'card_associate' or old.data<>p_data then raise exception 'portal_idempotency_conflict';end if;
  return old.result;
 end if;
 issuer_name:=btrim(p_data->>'issuer');
 if length(issuer_name) not between 2 and 100 or issuer_name~'[[:cntrl:]]' or issuer_name~'([0-9][ -]*){6,}'
  or p_data->>'last4'!~'^[0-9]{4}$' or p_data->>'expiry_month'!~'^(0[1-9]|1[0-2])$' or p_data->>'expiry_year'!~'^20[0-9]{2}$'
  or p_data->>'currency' not in ('EUR','CHF','USD','CAD','GBP') then raise exception 'portal_invalid';end if;
 expiry:=make_date((p_data->>'expiry_year')::integer,(p_data->>'expiry_month')::integer,1);
 if expiry<date_trunc('month',now() at time zone 'UTC')::date or expiry>make_date(extract(year from now() at time zone 'UTC')::integer+20,12,1) then raise exception 'portal_card_expiry';end if;
 if exists(select 1 from client_private.card_records where user_id=u and status<>'archived' and lower(issuer)=lower(issuer_name) and last4=p_data->>'last4' and expiry_month=p_data->>'expiry_month' and expiry_year=p_data->>'expiry_year' and currency=p_data->>'currency') then raise exception 'portal_card_duplicate';end if;
 if (select count(*) from client_private.card_records where user_id=u and status<>'archived')>=10 then raise exception 'portal_card_limit';end if;
 if (select count(*) from client_private.commands where user_id=u and command='card_associate' and created_at>now()-interval '1 hour')>=5 then raise exception 'portal_rate_limit';end if;
 insert into client_private.card_records(id,user_id,cardholder,issuer,mode,last4,expiry_month,expiry_year,currency,source)
 values(ident,u,p.name,issuer_name,'existing_reference',p_data->>'last4',p_data->>'expiry_month',p_data->>'expiry_year',p_data->>'currency','client');
 result:=jsonb_build_object('id',ident,'status','recorded');
 insert into client_private.commands(user_id,request_id,command,data,result) values(u,p_request_id,'card_associate',p_data,result);
 return result;
end $$;
revoke all on function public.client_card_associate(jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function public.client_card_associate(jsonb,uuid) to authenticated;
-- Existing v9 contracts remain compatible; old databases simply disable this optional feature.
create or replace function public.client_portal_capabilities() returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('schema_version',9,'self_card_association',true)
$$;
commit;
