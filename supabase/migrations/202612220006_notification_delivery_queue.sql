create table public.notification_delivery_queue (
  notification_id uuid primary key references public.notifications(id) on delete cascade,
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  claimed_until timestamptz
);
alter table public.notification_delivery_queue enable row level security;
create function public.enqueue_notification_delivery() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  insert into public.notification_delivery_queue(notification_id) values(new.id) on conflict do nothing;
  return new;
end $$;
create trigger notification_delivery_enqueue after insert on public.notifications
for each row execute function public.enqueue_notification_delivery();

create function public.enqueue_missed_call_delivery() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  delete from public.notification_push_deliveries where notification_id=new.id;
  insert into public.notification_delivery_queue(notification_id) values(new.id)
    on conflict(notification_id) do update set available_at=now(),claimed_until=null;
  return new;
end $$;
create trigger missed_call_delivery_enqueue after update of title on public.notifications
for each row when (old.title is distinct from new.title and new.notification_type='call_invite' and new.title like 'Missed % call')
execute function public.enqueue_missed_call_delivery();

create function public.claim_notification_deliveries()
returns setof uuid language sql volatile security definer set search_path=public,pg_temp as $$
  update public.notification_delivery_queue q set claimed_until=now()+interval '2 minutes',attempts=q.attempts+1
  where q.notification_id in (
    select notification_id from public.notification_delivery_queue
    where available_at<=now() and (claimed_until is null or claimed_until<now())
    order by available_at for update skip locked limit 25
  ) returning q.notification_id
$$;
revoke all on function public.claim_notification_deliveries(), public.enqueue_notification_delivery() from public,anon,authenticated;
grant execute on function public.claim_notification_deliveries() to service_role;

create function public.expire_pending_call_notifications() returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_call uuid;
begin
  for v_call in select distinct i.call_id from public.study_call_invitations i
    join public.study_calls c on c.id=i.call_id
    where i.status='invited' and i.created_at<now()-interval '45 seconds' and c.status in ('ringing','active')
  loop perform public.refresh_study_call_lifecycle(v_call); end loop;
end $$;
revoke all on function public.expire_pending_call_notifications() from public,anon,authenticated;
grant execute on function public.expire_pending_call_notifications() to service_role;
