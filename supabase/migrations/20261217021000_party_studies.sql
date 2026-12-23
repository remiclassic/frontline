create table public.party_studies(
 owner uuid references auth.users(id) on delete cascade,
 captain text check(captain ~ '^[a-f0-9]{32}$'),
 chapter text check(chapter ~ '^(0[1-9]|1[0-6]|D0[1-9]|D1[0-2])$'),
 answer text not null,
 finished_at timestamptz not null,
 primary key(owner,captain,chapter)
);
alter table public.party_studies enable row level security;
revoke all on public.party_studies from public, anon, authenticated;
grant select on public.party_studies to authenticated;
create policy read_my_studies on public.party_studies for select to authenticated using(owner=(select auth.uid()));
create function public.complete_study(proof text,party jsonb,story_id text,decision text,finished timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare found_count integer;
begin
 if not exists(select from frontline_private.coop_writer where digest=sha256(convert_to(proof,'UTF8'))) then
   raise insufficient_privilege;
 end if;
 if jsonb_array_length(party) not between 2 and 8 then raise exception 'Invalid party';end if;
 insert into public.party_studies as j(owner,captain,chapter,answer,finished_at)
 select p.owner,p.captain,story_id,decision,finished
 from jsonb_to_recordset(party) as p(owner uuid,captain text)
 where exists(select from public.captain_saves s where s.owner=p.owner and s.captain=p.captain)
 on conflict(owner,captain,chapter) do update set
 answer=case when excluded.finished_at>j.finished_at then excluded.answer else j.answer end,
 finished_at=greatest(j.finished_at,excluded.finished_at);
 get diagnostics found_count = row_count;
 if found_count<>jsonb_array_length(party) then raise exception 'Invalid participant';end if;
end $$;
revoke all on function public.complete_study(text,jsonb,text,text,timestamptz) from public,authenticated;
grant execute on function public.complete_study(text,jsonb,text,text,timestamptz) to anon;
