-- Campaign backups only. Never use player snapshots as proof of ownership.
create schema if not exists frontline_private;
revoke all on schema frontline_private from public, anon, authenticated;
create table public.captain_saves (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  captain text not null check (captain ~ '^[0-9a-f]{32}$'),
  revision integer not null check (revision > 0),
  saved_at timestamptz not null default now(),
  name text not null check (length(name) between 1 and 128),
  snapshot text not null check (octet_length(snapshot) between 1 and 6291456),
  primary key (owner,captain,revision)
);
alter table public.captain_saves enable row level security;
revoke all on public.captain_saves from public, anon, authenticated;
grant select on public.captain_saves to authenticated;
grant insert(owner,captain,revision,name,snapshot) on public.captain_saves to authenticated;
create policy read_own on public.captain_saves for select to authenticated
  using (owner = (select auth.uid()));
create policy append_own on public.captain_saves for insert to authenticated
  with check (owner = (select auth.uid()));

-- Serialize per account. Concurrent attempts to advance from one base cannot both win.
create function frontline_private.check_save() returns trigger
language plpgsql security definer set search_path = '' as $$
declare head integer;
begin
  if new.owner is distinct from auth.uid() then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.owner::text,0));
  select coalesce(max(revision),0) into head from public.captain_saves
    where owner=new.owner and captain=new.captain;
  if new.revision <> head+1 then raise unique_violation using message='Revision conflict'; end if;
  if head=0 and (select count(*) from public.captain_saves where owner=new.owner and revision=1)>=5
    then raise exception 'Cloud roster full'; end if;
  if (new.snapshot::jsonb->>'version') is distinct from '1'
     or (new.snapshot::jsonb->>'id') is distinct from new.captain
     or jsonb_typeof(new.snapshot::jsonb->'data') is distinct from 'object'
    then raise exception 'Invalid snapshot'; end if;
  if head>0 and exists(select 1 from public.captain_saves where owner=new.owner
      and captain=new.captain and revision=head and saved_at > now()-interval '3 seconds')
    then raise exception 'Retry later'; end if;
  -- Retain the original link and 30 most recent checkpoints.
  delete from public.captain_saves where owner=new.owner and captain=new.captain
    and revision>1 and revision<=new.revision-30;
  return new;
end $$;
revoke all on function frontline_private.check_save() from public, anon, authenticated;
create trigger validate_checkpoint before insert on public.captain_saves
for each row execute function frontline_private.check_save();
