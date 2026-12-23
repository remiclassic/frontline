-- Development only. No new account, client RPC, grants or inventory.
-- The authenticated central service records the verified transition in the
-- same transaction as the event and the existing official ledger operation.
alter table frontline_private.warcamp_events
  add column seat_seq bigint,
  add column authority_pose jsonb,
  add constraint warcamp_valid_pose check (
    (seat_seq is null and authority_pose is null) or (
      seat_seq is not null and seat_seq between 1 and 9007199254740991
      and authority_pose is not null and jsonb_typeof(authority_pose)='object'
      and authority_pose ?& array['x','y','z']
      and jsonb_typeof(authority_pose->'x')='number'
      and jsonb_typeof(authority_pose->'y')='number'
      and jsonb_typeof(authority_pose->'z')='number'
      and (authority_pose->>'x')::numeric between -145 and 145
      and (authority_pose->>'z')::numeric between -145 and 145
      and (authority_pose->>'y')::numeric between -30 and 80
    )
  ),
  add constraint warcamp_account_sequence unique(room,owner,captain,seat_seq);

create function frontline_private.warcamp_account_event(
  p_room uuid,p_epoch bigint,p_expected bigint,p_request uuid,
  p_owner uuid,p_captain text,p_site integer,p_stage integer,
  p_seq bigint,p_pose jsonb
) returns bigint language plpgsql security invoker set search_path='' as $$
declare
  n bigint;
  prior frontline_private.warcamp_events%rowtype;
begin
  if p_seq is null or p_pose is null then raise insufficient_privilege; end if;
  perform 1 from frontline_private.warcamp_runs where room=p_room and epoch=p_epoch for update;
  if not found then raise exception 'Inactive authority'; end if;
  select * into prior from frontline_private.warcamp_events where request_id=p_request;
  if found then
    if prior.seat_seq is distinct from p_seq or prior.authority_pose is distinct from p_pose
      then raise exception 'Conflicting replay'; end if;
  elsif exists(select from frontline_private.warcamp_events where room=p_room
    and owner=p_owner and captain=p_captain and seat_seq>=p_seq)
    then raise exception 'Stale seat sequence'; end if;
  n:=frontline_private.warcamp_site(p_room,p_epoch,p_expected,p_request,p_owner,p_captain,p_site,p_stage);
  update frontline_private.warcamp_events set seat_seq=p_seq,authority_pose=p_pose
    where room=p_room and revision=n and seat_seq is null;
  return n;
end $$;
revoke all on function frontline_private.warcamp_account_event(uuid,bigint,bigint,uuid,uuid,text,integer,integer,bigint,jsonb)
  from public,anon,authenticated;
