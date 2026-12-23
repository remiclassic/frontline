-- Non-consumable products. Only a verified provider handler may record events.
create table frontline_private.product_catalog(
 provider text not null, sku text not null, item text not null check(length(item)>0),
 primary key(provider,sku)
);
create table frontline_private.purchase_events(
 provider text not null, event_id text not null, receipt text not null,
 owner uuid not null references auth.users(id) on delete cascade,
 sku text not null, kind text not null check(kind in ('paid','refunded')),
 received_at timestamptz not null default now(),
 primary key(provider,event_id),
 foreign key(provider,sku) references frontline_private.product_catalog
);
create index purchase_receipt on frontline_private.purchase_events(provider,receipt);
create index purchase_owner on frontline_private.purchase_events(owner);
revoke all on frontline_private.product_catalog,frontline_private.purchase_events from public,anon,authenticated;
create function public.record_purchase(p_provider text,p_event text,p_receipt text,p_owner uuid,p_sku text,p_kind text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if length(trim(p_receipt))=0 or length(trim(p_event))=0 then raise exception 'Missing reference'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_provider||':'||p_receipt,0));
 if exists(select from frontline_private.purchase_events where provider=p_provider and receipt=p_receipt
   and (owner<>p_owner or sku<>p_sku)) then raise exception 'Receipt already bound'; end if;
 insert into frontline_private.purchase_events(provider,event_id,receipt,owner,sku,kind)
 values(p_provider,p_event,p_receipt,p_owner,p_sku,p_kind) on conflict do nothing;
 if not found and not exists(select from frontline_private.purchase_events where provider=p_provider and event_id=p_event
   and receipt=p_receipt and owner=p_owner and sku=p_sku and kind=p_kind) then raise exception 'Conflicting event'; end if;
end $$;
revoke all on function public.record_purchase(text,text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.record_purchase(text,text,text,uuid,text,text) to service_role;
create function public.owned_products() returns table(item text)
language sql stable security definer set search_path='' as $$
 select distinct c.item from frontline_private.purchase_events p
 join frontline_private.product_catalog c using(provider,sku)
 where p.owner=(select auth.uid()) and p.kind='paid'
 and not exists(select from frontline_private.purchase_events r
   where r.provider=p.provider and r.receipt=p.receipt and r.kind='refunded')
$$;
revoke all on function public.owned_products() from public,anon;
grant execute on function public.owned_products() to authenticated;
