-- Trusted central writer only. This is NOT an RPC and no room is enabled by
-- this migration. Browser and community hosts must never receive this role.
-- Captain identity must come from a verified seat. Only a validated authority
-- transition may call this routine, never a client request or save snapshot.
create table frontline_private.warcamp_runs (
  room uuid primary key,
  epoch bigint not null check (epoch>0),
  revision bigint not null default 0 check (revision>=0),
  credit_enabled boolean not null default false
);
create table frontline_private.warcamp_events (
  room uuid not null references frontline_private.warcamp_runs(room),
  revision bigint not null check (revision>0),
  epoch bigint not null,
  request_id uuid not null unique,
  site integer not null check (site between 0 and 4),
  stage integer not null check (stage between 1 and 3),
  owner uuid references auth.users(id) on delete set null,
  captain text not null check (captain ~ '^[0-9a-f]{32}$'),
  recorded_at timestamptz not null default clock_timestamp(),
  primary key(room,revision),
  unique(room,site,stage)
);
alter table frontline_private.warcamp_runs enable row level security;
alter table frontline_private.warcamp_events enable row level security;
revoke all on frontline_private.warcamp_runs,frontline_private.warcamp_events from public,anon,authenticated;

-- One row lock linearizes handoff, reconnect replay and simultaneous attempts.
-- The room sequence records only non-repeatable south-route interactions.
-- The existing official ledger owns the inventory and has its own per-Captain
-- transaction lock. Neither a host change nor a room reset renews a receipt.
create function frontline_private.warcamp_site(
  p_room uuid,p_epoch bigint,p_expected bigint,p_request uuid,
  p_owner uuid,p_captain text,p_site integer,p_stage integer
) returns bigint language plpgsql security invoker set search_path='' as $$
declare
  run frontline_private.warcamp_runs%rowtype;
  prior frontline_private.warcamp_events%rowtype;
  prerequisite integer;
begin
  if p_owner is null or p_captain is null or p_request is null or p_expected is null
     or p_site is null or p_site not between 0 and 4 or p_stage is null
     or p_stage not between 1 and (case when p_site=3 then 3 else 1 end)
     or not exists (select from public.captain_saves where owner=p_owner and captain=p_captain)
    then raise insufficient_privilege; end if;
  select * into run from frontline_private.warcamp_runs where room=p_room for update;
  if not found or run.epoch is distinct from p_epoch then raise exception 'Inactive authority'; end if;
  select * into prior from frontline_private.warcamp_events where request_id=p_request;
  if found then
    if (prior.room,prior.owner,prior.captain,prior.site,prior.stage,prior.revision)
       is distinct from (p_room,p_owner,p_captain,p_site,p_stage,p_expected+1)
       then raise exception 'Request reused'; end if;
    return prior.revision;
  end if;
  if run.revision<>p_expected then raise exception 'Stale regional revision'; end if;
  prerequisite:=case when p_site=1 then 0 when p_site=3 and p_stage=1 then 2
                     when p_site in (3,4) then 3 end;
  if prerequisite is not null and not exists (
      select from frontline_private.warcamp_events where room=p_room and site=prerequisite
        and stage=case when p_site=4 then 3 when prerequisite=3 then p_stage-1 else 1 end
    ) then raise exception 'Incomplete regional prerequisites'; end if;
  insert into frontline_private.warcamp_events
    (room,revision,epoch,request_id,site,stage,owner,captain)
    values(p_room,p_expected+1,p_epoch,p_request,p_site,p_stage,p_owner,p_captain);
  update frontline_private.warcamp_runs set revision=p_expected+1 where room=p_room;
  if p_site=4 and run.credit_enabled then
    perform frontline_private.official_apply(p_owner,p_captain,
      'play/warcamp/south/1',null,'play','warcamp/south/1');
  end if;
  return p_expected+1;
end $$;
revoke all on function frontline_private.warcamp_site(uuid,bigint,bigint,uuid,uuid,text,integer,integer)
  from public,anon,authenticated;
