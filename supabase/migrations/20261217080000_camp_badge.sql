-- One public-facing badge per account. Resolve paid inventory on every read,
-- so a refunded item cannot be restored from a Captain snapshot.
create table frontline_private.camp_badge(
 owner uuid primary key references auth.users(id) on delete cascade,
 badge text not null check (badge in ('plain','pine','tide','sunrise'))
);
alter table frontline_private.camp_badge enable row level security;
revoke all on frontline_private.camp_badge from public,anon,authenticated;
create function public.camp_badge(chosen text default null) returns text
language plpgsql security definer set search_path='' as $$
declare current_badge text; uid uuid:=auth.uid();
begin
 if uid is null then raise insufficient_privilege; end if;
 if chosen is not null then
   if chosen='sunrise' and not exists(select from public.owned_products() where item='badge.sunrise') then
     raise insufficient_privilege;
   end if;
   insert into frontline_private.camp_badge values(uid,chosen)
     on conflict(owner) do update set badge=excluded.badge;
 end if;
 select badge into current_badge from frontline_private.camp_badge where owner=uid;
 if current_badge='sunrise' and not exists(select from public.owned_products() where item='badge.sunrise') then
   return 'plain';
 end if;
 return coalesce(current_badge,'plain');
end $$;
revoke all on function public.camp_badge(text) from public,anon;
grant execute on function public.camp_badge(text) to authenticated;
