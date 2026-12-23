-- Each account explicitly remembers up to one private party. The server
-- issues a fresh share code after a restart. Only this internal UUID persists.
create table frontline_private.saved_party(
  owner uuid primary key references auth.users(id) on delete cascade,
  party uuid not null,
  leader uuid references auth.users(id) on delete set null
);
create index saved_party_group on frontline_private.saved_party(party);
create index saved_party_leader on frontline_private.saved_party(leader);
alter table frontline_private.saved_party enable row level security;
revoke all on frontline_private.saved_party from public,anon,authenticated;

create function public.saved_party(proof text, actor_id uuid, operation text, party_id uuid, leader_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from frontline_private.coop_writer where digest=sha256(convert_to(proof,'UTF8'))) then
    raise insufficient_privilege;
  end if;
  if actor_id is null or operation is null then raise invalid_parameter_value; end if;
  if operation in ('save','transfer') then
    if party_id is null or leader_id is null then raise invalid_parameter_value; end if;
    perform pg_advisory_xact_lock(hashtextextended(party_id::text,84));
    if operation='save' then
      insert into frontline_private.saved_party(owner,party,leader)
        values(actor_id,party_id,coalesce((select leader from frontline_private.saved_party where party=party_id limit 1),leader_id))
        on conflict(owner) do update set party=excluded.party,leader=excluded.leader;
      if (select count(*) from frontline_private.saved_party where party=party_id)>8 then
        raise check_violation;
      end if;
    else
      -- The live leader is the first connected member and can be acting on
      -- behalf of an offline leader. The game server verifies that authority.
      update frontline_private.saved_party set leader=leader_id where party=party_id;
    end if;
  elsif operation='forget' then
    delete from frontline_private.saved_party where owner=actor_id;
  elsif operation<>'load' then
    raise invalid_parameter_value;
  end if;
  return coalesce((select jsonb_build_object('party',party,'leader',leader)
    from frontline_private.saved_party where owner=actor_id),'{}'::jsonb);
end;
$$;
revoke all on function public.saved_party(text,uuid,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.saved_party(text,uuid,text,uuid,uuid) to anon;
