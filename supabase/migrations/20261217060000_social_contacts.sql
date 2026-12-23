-- Only the live server can read or change these account relationships.
create table frontline_private.social_contacts(
  owner uuid references auth.users(id) on delete cascade,
  peer uuid references auth.users(id) on delete cascade,
  blocked boolean not null,
  primary key(owner,peer), check(owner<>peer)
);
create index social_contacts_peer on frontline_private.social_contacts(peer);
alter table frontline_private.social_contacts enable row level security;
revoke all on frontline_private.social_contacts from public,anon,authenticated;

-- Friend consent is checked against the pending request on the authoritative
-- server. The transaction keeps both directions and block exclusions atomic.
create function public.social_contacts(proof text, actor_id uuid, peer_id uuid, operation text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from frontline_private.coop_writer where digest=sha256(convert_to(proof,'UTF8'))) then
    raise insufficient_privilege;
  end if;
  if actor_id is null or operation is null then raise invalid_parameter_value; end if;
  if operation<>'load' then
    if peer_id is null or actor_id=peer_id then raise invalid_parameter_value; end if;
    perform pg_advisory_xact_lock(hashtextextended(least(actor_id,peer_id)::text,83));
    perform pg_advisory_xact_lock(hashtextextended(greatest(actor_id,peer_id)::text,83));
    if operation='accept' then
      insert into frontline_private.social_contacts(owner,peer,blocked)
        values(actor_id,peer_id,false),(peer_id,actor_id,false) on conflict do nothing;
      if exists(select from frontline_private.social_contacts where owner in (actor_id,peer_id)
        and peer in (actor_id,peer_id) and blocked)
        or exists(select from frontline_private.social_contacts where owner in (actor_id,peer_id)
        and not blocked group by owner having count(*)>64)
        then raise check_violation; end if;
    elsif operation='block' or operation='remove' then
      delete from frontline_private.social_contacts where owner in (actor_id,peer_id)
        and peer in (actor_id,peer_id) and not blocked;
      if operation='block' then
        insert into frontline_private.social_contacts(owner,peer,blocked)
          values(actor_id,peer_id,true) on conflict do nothing;
        if (select count(*) from frontline_private.social_contacts where owner=actor_id and blocked)>128
          then raise check_violation; end if;
      end if;
    elsif operation='unblock' then
      delete from frontline_private.social_contacts where owner=actor_id and peer=peer_id and blocked;
    else raise invalid_parameter_value;
    end if;
  end if;
  return (select jsonb_build_object(
    'friends',coalesce(jsonb_agg(peer) filter(where not blocked),'[]'::jsonb),
    'blocked',coalesce(jsonb_agg(peer) filter(where blocked),'[]'::jsonb))
    from frontline_private.social_contacts where owner=actor_id);
end;
$$;
revoke all on function public.social_contacts(text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.social_contacts(text,uuid,uuid,text) to anon;
