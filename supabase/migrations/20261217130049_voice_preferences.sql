-- Opt-in mix levels and directional listener aliases only. No microphone or
-- device identifiers, names, audios, contacts, or other users' account IDs.
create table frontline_private.voice_preferences(
  owner uuid primary key references auth.users(id) on delete cascade,
  nearby int not null default 80 check(nearby between 0 and 100),
  radio int not null default 80 check(radio between 0 and 100),
  muted text[] not null default '{}' check(cardinality(muted)<=1024)
);
alter table frontline_private.voice_preferences enable row level security;
revoke all on frontline_private.voice_preferences from public,authenticated,anon;
create function public.voice_preferences(p_owner uuid,p_patch jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); current_row frontline_private.voice_preferences%rowtype; aliases text[];
begin
  if uid is null or uid is distinct from p_owner then raise insufficient_privilege; end if;
  if p_patch is null or jsonb_typeof(p_patch)<>'object' or octet_length(p_patch::text)>4096
    or (p_patch-array['nearby','radio','mute','unmute'])<>'{}'
    or (p_patch?'nearby' and (jsonb_typeof(p_patch->'nearby')<>'number' or p_patch->>'nearby'!~'^[0-9]{1,3}$'))
    or (p_patch?'radio' and (jsonb_typeof(p_patch->'radio')<>'number' or p_patch->>'radio'!~'^[0-9]{1,3}$'))
    or (p_patch?'unmute' and (jsonb_typeof(p_patch->'unmute')<>'string' or p_patch->>'unmute'!~'^[a-zA-Z0-9_-]{22}$'))
    or (p_patch?'mute' and jsonb_typeof(p_patch->'mute')<>'array')
    then raise exception 'Invalid preferences'; end if;
  select coalesce(array_agg(a),'{}') into aliases from jsonb_array_elements_text(p_patch->'mute') a;
  if cardinality(aliases)>100 or exists(select from unnest(aliases) a where a is null or a!~'^[a-zA-Z0-9_-]{22}$')
    then raise exception 'Invalid aliases'; end if;
  insert into frontline_private.voice_preferences(owner) values(uid) on conflict do nothing;
  select * into current_row from frontline_private.voice_preferences where owner=uid for update;
  if p_patch<>'{}' then
    update frontline_private.voice_preferences set
      nearby=coalesce((p_patch->>'nearby')::int,current_row.nearby),
      radio=coalesce((p_patch->>'radio')::int,current_row.radio),
      muted=array(select distinct a from unnest(current_row.muted||aliases) a
                    where a is distinct from p_patch->>'unmute' order by a)
    where owner=uid returning * into current_row;
  end if;
  return to_jsonb(current_row)-'owner';
end $$;
revoke all on function public.voice_preferences(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.voice_preferences(uuid,jsonb) to authenticated;
