-- Fly holds the random write capability. Only its digest is provisioned outside migrations.
create table frontline_private.coop_writer (singleton boolean primary key check(singleton), digest bytea not null);
revoke all on frontline_private.coop_writer from public,anon,authenticated;
create table public.coop_journal(
 owner uuid references auth.users(id) on delete cascade,
 captain text check(captain ~ '^[a-f0-9]{32}$'),
 route text, chapter int, won boolean not null, checkpoint jsonb,
 played_at timestamptz not null default now(), primary key(owner,captain,route,chapter)
);
alter table public.coop_journal enable row level security;
revoke all on public.coop_journal from public,anon,authenticated;
grant select on public.coop_journal to authenticated;
create policy read_own on public.coop_journal for select to authenticated using(owner=(select auth.uid()));
create function public.finish_coop(proof text, party jsonb, route_id text, step int, victory boolean, destination jsonb, finished timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from frontline_private.coop_writer where digest=sha256(convert_to(proof,'UTF8'))) then
   raise insufficient_privilege;
 end if;
 insert into public.coop_journal as j(owner,captain,route,chapter,won,checkpoint,played_at)
 select p.owner,p.captain,route_id,step,victory,destination,finished
 from jsonb_to_recordset(party) as p(owner uuid,captain text)
 where exists(select from public.captain_saves s where s.owner=p.owner and s.captain=p.captain)
 on conflict(owner,captain,route,chapter) do update set won=j.won or excluded.won,
 checkpoint=case when excluded.played_at>j.played_at then excluded.checkpoint else j.checkpoint end,
 played_at=greatest(j.played_at,excluded.played_at);
end $$;
revoke all on function public.finish_coop(text,jsonb,text,int,boolean,jsonb,timestamptz) from public,authenticated;
grant execute on function public.finish_coop(text,jsonb,text,int,boolean,jsonb,timestamptz) to anon;
