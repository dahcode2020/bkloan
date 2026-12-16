-- Run ONCE in the secured SQL console of the ADMIN identity project, after migration.
-- Official owner: contact@helvetiaflow.com (create/confirm in ADMIN Auth first).
-- Replace only these two placeholders with existing, confirmed ADMIN identities.
-- No password, secret, client profile or opening balance belongs in this script.
do $$
declare
  owner_email text := 'CHANGE_OWNER_EMAIL';
  reviewer_email text := 'CHANGE_REVIEWER_EMAIL';
  owner_id uuid; reviewer_id uuid; space_id uuid; space_mode text;
begin
  select id into owner_id from auth.users where lower(email)=lower(owner_email) and email_confirmed_at is not null;
  select id into reviewer_id from auth.users where lower(email)=lower(reviewer_email) and email_confirmed_at is not null;
  if owner_id is null or reviewer_id is null or owner_id=reviewer_id then
    raise exception 'Provision two distinct confirmed administrator identities first';
  end if;
  foreach space_mode in array array['sandbox','internal'] loop
    if (select count(*) from group_private.workspaces where label='Groupe privé' and mode=space_mode)>1 then raise exception 'Ambiguous workspace; review manually'; end if;
    select id into space_id from group_private.workspaces where label='Groupe privé' and mode=space_mode;
    if space_id is null then
      insert into group_private.workspaces(label,mode) values('Groupe privé',space_mode) returning id into space_id;
    end if;
    insert into group_private.members(workspace_id,user_id,role) values(space_id,owner_id,'owner') on conflict do nothing;
    insert into group_private.members(workspace_id,user_id,role) values(space_id,reviewer_id,'reviewer') on conflict do nothing;
  end loop;
end $$;
