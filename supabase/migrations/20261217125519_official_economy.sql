-- A checkpoint is the post-transaction image. The latest immutable row is
-- authoritative, so there is no mutable inventory cache to drift out of sync.
-- No offline snapshot, purchase badge, or user metadata is a reward source.
create table frontline_private.official_ledger(
  owner uuid not null references auth.users(id) on delete cascade,
  captain text not null check(captain ~ '^[a-f0-9]{32}$'),
  revision bigint not null check(revision>0),
  receipt text not null,
  action text not null check(action in ('play','win','equip','unequip','craft','salvage','restore')),
  value text not null, minted uuid, state jsonb not null,
  recorded_at timestamptz not null default clock_timestamp(),
  primary key(owner,captain,revision),
  unique(owner,captain,receipt), unique(minted),
  check((state->>'revision')::bigint=revision and (state->>'scrap')::int>=0 and (state->>'xp')::int>=0)
);
alter table frontline_private.official_ledger enable row level security;
revoke all on frontline_private.official_ledger from public,anon,authenticated;

create function frontline_private.official_at(uid uuid, cid text, target bigint default null)
returns jsonb language sql stable set search_path='' as $$
  select coalesce((select state from frontline_private.official_ledger
    where owner=uid and captain=cid and (target is null or revision=target)
    order by revision desc limit 1),
    case when target is null or target=0 then
      '{"revision":0,"xp":0,"scrap":0,"items":[],"equipped":{},"materials":{"hide":0,"horn":0,"crystal":0}}'::jsonb end)
$$;
revoke all on function frontline_private.official_at(uuid,text,bigint) from public,anon,authenticated;

-- Callers never supply prices, reward amounts, gear identities or item slots
-- for equipment changes. All operations on a Captain share a transaction lock.
create function frontline_private.official_apply(uid uuid,cid text,token text,expected bigint,op text,arg text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  s jsonb; item jsonb; slot text; part text; minted_id uuid;
  previous frontline_private.official_ledger%rowtype;
  n bigint; xp int; scrap int;
begin
  if uid is null or cid is null or token is null or op is null or arg is null
    or not exists(select 1 from public.captain_saves where owner=uid and captain=cid)
    then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text||cid,0));
  s:=frontline_private.official_at(uid,cid);
  select * into previous from frontline_private.official_ledger
    where owner=uid and captain=cid and receipt=token;
  if found then
    if previous.action<>op or previous.value<>arg then raise exception 'Request reused'; end if;
    return s;
  end if;
  n:=(s->>'revision')::bigint;
  if op not in ('play','win') and expected is distinct from n then raise exception 'Stale locker'; end if;
  -- Cap client-triggered snapshot churn, without delaying rewards or retries.
  if op in ('craft','equip','unequip','salvage') and exists(
    select from frontline_private.official_ledger where owner=uid and captain=cid
      and revision>n-30 and receipt like 'request/%' and recorded_at>clock_timestamp()-interval '1 minute'
      offset 19
  ) then raise exception 'Locker cooling down'; end if;
  xp:=(s->>'xp')::int; scrap:=(s->>'scrap')::int;
  if op='play' then
    xp:=xp+25; scrap:=scrap+2;
  elsif op in ('win','craft') then
    if op='win' then
      xp:=xp+100; scrap:=scrap+4;
      -- Stable Bell battle indexes, including both two-field chapters.
      part:=case arg when 'ninth-bell/4' then 'horn' when 'ninth-bell/21' then 'crystal'
                     when 'ninth-bell/22' then 'horn' end;
      slot:=case arg when 'ninth-bell/4' then 'chest' when 'ninth-bell/21' then 'head'
                     when 'ninth-bell/22' then 'gloves'
                     else (array['head','chest','gloves','boots'])[1+get_byte(sha256(convert_to(arg,'UTF8')),0)%4] end;
      if part is not null then
        s:=jsonb_set(s,'{materials,hide}',to_jsonb((s#>>'{materials,hide}')::int+1));
        s:=jsonb_set(s,array['materials',part],to_jsonb((s->'materials'->>part)::int+1));
      end if;
    else
      if arg not in ('head','chest','gloves','boots') or scrap<6 then raise exception 'Invalid recipe or insufficient scrap'; end if;
      slot:=arg; scrap:=scrap-6;
    end if;
    minted_id:=gen_random_uuid();
    item:=jsonb_build_object('id',minted_id,'kind','armor','slot',slot,'origin',case when op='win' then arg else 'crafted' end);
    s:=jsonb_set(s,'{items}',(s->'items')||jsonb_build_array(item));
  elsif op in ('equip','unequip','salvage') then
    select v into item from jsonb_array_elements(s->'items') v where v->>'id'=arg;
    if not found then raise exception 'Item not owned'; end if;
    slot:=item->>'slot';
    if op='equip' then
      if s->'equipped'->>slot=arg then raise exception 'Already equipped'; end if;
      -- Only one hunt signature can be active. Equipping a new trophy puts
      -- the previous one back into the same Captain's locker.
      if item->>'origin' in ('ninth-bell/4','ninth-bell/21','ninth-bell/22') then
        s:=jsonb_set(s,'{equipped}',coalesce((select jsonb_object_agg(e.key,e.value)
          from jsonb_each_text(s->'equipped') e where not exists(
            select from jsonb_array_elements(s->'items') a where a->>'id'=e.value
              and a->>'origin' in ('ninth-bell/4','ninth-bell/21','ninth-bell/22'))),'{}'));
      end if;
      s:=jsonb_set(s,array['equipped',slot],to_jsonb(arg));
    elsif op='unequip' then
      if s->'equipped'->>slot is distinct from arg then raise exception 'Item not equipped'; end if;
      s:=s #- array['equipped',slot];
    else
      if s->'equipped'->>slot=arg then raise exception 'Unequip first'; end if;
      s:=jsonb_set(s,'{items}',(select coalesce(jsonb_agg(v),'[]'::jsonb)
        from jsonb_array_elements(s->'items') v where v->>'id'<>arg));
      scrap:=scrap+2;
    end if;
  elsif op='restore' then
    if arg::bigint<0 or arg::bigint>=n then raise exception 'Invalid restore point'; end if;
    s:=frontline_private.official_at(uid,cid,arg::bigint);
    if s is null then raise exception 'Missing restore point'; end if;
    xp:=(s->>'xp')::int; scrap:=(s->>'scrap')::int;
  else raise exception 'Unsupported operation'; end if;
  s:=s||jsonb_build_object('revision',n+1,'xp',xp,'scrap',scrap);
  insert into frontline_private.official_ledger(owner,captain,revision,receipt,action,value,minted,state)
    values(uid,cid,n+1,token,op,arg,minted_id,s);
  return s;
end $$;
revoke all on function frontline_private.official_apply(uuid,text,text,bigint,text,text) from public,anon,authenticated;

-- Existing journal rows are the only legacy reward evidence. A later first
-- victory can unlock its own receipt after a failed attempt. Replays cannot.
create function frontline_private.official_credit(uid uuid,cid text,route_id text,step int,victory boolean)
returns void language plpgsql security definer set search_path='' as $$
declare source text:=route_id||'/'||step;
begin
  if step<0 or step>=(case route_id
    when 'ninth-bell' then 30 when 'bell-fields' then 10 when 'sanctuary-assault' then 1
    when 'highpass' then 6 when 'containment' then 6 when 'blueshore' then 6 when 'canopy' then 6
    when 'ironcapital' then 6 when 'longroad' then 6 when 'riverline' then 4 when 'coldfront' then 2
    when 'lantern' then 4 else 0 end) then return; end if;
  perform frontline_private.official_apply(uid,cid,'play/'||source,null,'play',source);
  if victory then perform frontline_private.official_apply(uid,cid,'win/'||source,null,'win',source); end if;
end $$;
revoke all on function frontline_private.official_credit(uuid,text,text,int,boolean) from public,anon,authenticated;
create function frontline_private.official_journal_trigger() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform frontline_private.official_credit(new.owner,new.captain,new.route,new.chapter,new.won);
  return new;
end $$;
revoke all on function frontline_private.official_journal_trigger() from public,anon,authenticated;
create trigger official_journal after insert or update of won on public.coop_journal
  for each row execute function frontline_private.official_journal_trigger();

-- The read and command RPCs resolve ownership from the JWT, never a device ID.
create function public.official_load(p_captain text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
  if uid is null or not exists(select from public.captain_saves where owner=uid and captain=p_captain)
    then raise insufficient_privilege; end if;
  return frontline_private.official_at(uid,p_captain);
end $$;
-- The official relay resolves this through the account's bearer token on
-- authentication. Client snapshots can never grant a crafted hunt signature.
create function public.official_signature(p_captain text) returns text
language sql stable security definer set search_path='' as $$
  with locker as (select public.official_load(p_captain) s)
  select case i->>'origin' when 'ninth-bell/4' then 'thornback'
    when 'ninth-bell/21' then 'frostfang' when 'ninth-bell/22' then 'stonemaw' end
  from locker, jsonb_array_elements(s->'items') i
  where i->>'origin' in ('ninth-bell/4','ninth-bell/21','ninth-bell/22')
    and s->'equipped'->>(i->>'slot')=i->>'id'
  limit 1
$$;
revoke all on function public.official_signature(text) from public,anon,authenticated;
grant execute on function public.official_signature(text) to authenticated;
create function public.official_change(p_captain text,p_request uuid,p_expected bigint,p_action text,p_value text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_request is null or p_expected is null or p_action is null or p_action not in ('equip','unequip','craft','salvage')
    or p_value is null or length(p_value)>36 then raise insufficient_privilege; end if;
  return frontline_private.official_apply(auth.uid(),p_captain,'request/'||p_request,p_expected,p_action,p_value);
end $$;
create function public.official_history(p_captain text,p_before bigint default null)
returns table(revision bigint,action text,value text,recorded_at timestamptz,item uuid,xp int,scrap int)
language sql stable security definer set search_path='' as $$
  select l.revision,l.action,l.value,l.recorded_at,l.minted,(l.state->>'xp')::int,(l.state->>'scrap')::int
    from frontline_private.official_ledger l where l.owner=auth.uid() and l.captain=p_captain
    and (p_before is null or l.revision<p_before) order by l.revision desc limit 25
$$;
revoke all on function public.official_load(text),public.official_change(text,uuid,bigint,text,text),
  public.official_history(text,bigint) from public,anon,authenticated;
grant execute on function public.official_load(text),public.official_change(text,uuid,bigint,text,text),
  public.official_history(text,bigint) to authenticated;

-- Ignore orphaned historical records. The current save is never parsed.
do $$
declare j record;
begin
  for j in select * from public.coop_journal c where exists(
    select from public.captain_saves s where s.owner=c.owner and s.captain=c.captain
  ) order by c.owner,c.captain,c.played_at,c.route,c.chapter loop
    perform frontline_private.official_credit(j.owner,j.captain,j.route,j.chapter,j.won);
  end loop;
end $$;
