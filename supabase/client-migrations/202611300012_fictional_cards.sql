-- CLIENT after 002–011. Synthetic identifiers only: 16 digits beginning with 0000 (not a bank IIN).
begin;
alter table client_private.card_records
 add column fictional_number text,
 add column fictional_cvv text,
 add column appearance text not null default 'charcoal' check(appearance in ('charcoal','navy','forest','plum')),
 add constraint fictional_card_pair check(
  (fictional_number is null and fictional_cvv is null) or
  (fictional_number is not null and fictional_cvv is not null and source='client' and mode='existing_reference'
   and fictional_number~'^0000[0-9]{12}$' and fictional_cvv~'^[0-9]{3}$' and right(fictional_number,4)=last4)
 );

-- Supplementary synthetic data and palette changes must not send a second "card updated" notice.
drop trigger card_notice on client_private.card_records;
create trigger card_notice after insert or update of cardholder,issuer,mode,last4,expiry_month,expiry_year,currency,status
 on client_private.card_records for each row execute function client_private.card_notice();

create function public.client_fictional_card_associate(p_data jsonb,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=client_private.check_identity(true);p client_private.profiles;old client_private.commands;c client_private.card_records;result jsonb;
 allowed text[]:=array['issuer','last4','expiry_month','expiry_year','currency','fictional_number','fictional_cvv','appearance'];
begin
 if p_request_id is null or p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>1500 then raise exception 'portal_invalid';end if;
 if exists(select 1 from jsonb_object_keys(p_data) k where not k=any(allowed)) or exists(select 1 from unnest(allowed) k where not p_data?k or jsonb_typeof(p_data->k) is distinct from 'string') then raise exception 'portal_invalid';end if;
 -- Real network card numbers are deliberately not supported, even through direct RPC calls.
 if p_data->>'fictional_number'!~'^0000[0-9]{12}$' or p_data->>'fictional_cvv'!~'^[0-9]{3}$'
  or right(p_data->>'fictional_number',4)<>p_data->>'last4' or p_data->>'appearance' not in ('charcoal','navy','forest','plum') then raise exception 'portal_fictional_card_required';end if;
 select * into p from client_private.profiles where user_id=u for update;
 if p.status<>'active' then raise exception 'portal_blocked';end if;
 if p.kyc<>'verified' then raise exception 'portal_kyc_required';end if;
 select * into old from client_private.commands where user_id=u and request_id=p_request_id;
 if found then
  select * into c from client_private.card_records where id=(old.result->>'id')::uuid and user_id=u;
  if old.command<>'card_associate' or c.id is null or c.fictional_number is distinct from p_data->>'fictional_number'
   or c.fictional_cvv is distinct from p_data->>'fictional_cvv' or c.appearance is distinct from p_data->>'appearance' then raise exception 'portal_idempotency_conflict';end if;
 end if;
 -- Reuse the ownership, expiry, duplicate, quota and idempotency checks from 011.
 -- Its command journal contains only masked metadata, not the synthetic full number or CVV.
 result:=public.client_card_associate(p_data-array['fictional_number','fictional_cvv','appearance'],p_request_id);
 update client_private.card_records set fictional_number=p_data->>'fictional_number',fictional_cvv=p_data->>'fictional_cvv',appearance=p_data->>'appearance'
  where id=(result->>'id')::uuid and user_id=u and (fictional_number is distinct from p_data->>'fictional_number' or fictional_cvv is distinct from p_data->>'fictional_cvv' or appearance is distinct from p_data->>'appearance');
 return result;
end $$;
revoke all on function public.client_fictional_card_associate(jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function public.client_fictional_card_associate(jsonb,uuid) to authenticated;
create or replace function public.client_portal_capabilities() returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('schema_version',9,'self_card_association',true,'self_fictional_cards',true)
$$;
commit;
