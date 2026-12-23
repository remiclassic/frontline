create table public.bell_runs(
 owner uuid references auth.users(id) on delete cascade,
 captain text check(captain ~ '^[a-f0-9]{32}$'),
 checkpoint jsonb not null,
 finished_at timestamptz not null,
 primary key(owner,captain)
);
alter table public.bell_runs enable row level security;
revoke all on public.bell_runs from public,anon,authenticated;
grant select on public.bell_runs to authenticated;
create policy read_my_run on public.bell_runs for select to authenticated using(owner=(select auth.uid()));
create function public.store_bell(proof text,party jsonb,progress jsonb,finished timestamptz,battle int,victory boolean)
returns void language plpgsql security definer set search_path='' as $$
declare found_count integer;
begin
 if not exists(select from frontline_private.coop_writer where digest=sha256(convert_to(proof,'UTF8'))) then
   raise insufficient_privilege;
 end if;
 if jsonb_array_length(party) not between 1 and 8 then raise exception 'Invalid party';end if;
 insert into public.bell_runs as j(owner,captain,checkpoint,finished_at)
 select p.owner,p.captain,progress,finished
 from jsonb_to_recordset(party) as p(owner uuid,captain text)
 where exists(select from public.captain_saves s where s.owner=p.owner and s.captain=p.captain)
 on conflict(owner,captain) do update set checkpoint=excluded.checkpoint,finished_at=excluded.finished_at
 where excluded.finished_at>=j.finished_at;
 get diagnostics found_count = row_count;
 if found_count<>jsonb_array_length(party) then raise exception 'Checkpoint changed';end if;
 if battle is not null then
   perform public.finish_coop(proof,party,'ninth-bell',battle,victory,null,finished);
 end if;
end $$;
revoke all on function public.store_bell(text,jsonb,jsonb,timestamptz,int,boolean) from public,authenticated;
grant execute on function public.store_bell(text,jsonb,jsonb,timestamptz,int,boolean) to anon;
