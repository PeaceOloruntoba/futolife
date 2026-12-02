-- Weekly FUTO Life leaderboard. Weeks run Sunday 00:00 through Saturday 23:50
-- in Africa/Lagos. Scores are calculated from server-generated activity logs.

alter table public.game_wallet_ledger drop constraint if exists game_wallet_ledger_entry_type_check;
alter table public.game_wallet_ledger add constraint game_wallet_ledger_entry_type_check
  check (entry_type in ('challenge_reward','store_purchase','ride_ticket_use','admin_adjustment','referral_reward','leaderboard_reward'));

create table if not exists public.weekly_leaderboard_winners (
  cycle_start date not null,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  rank integer not null check (rank between 1 and 5),
  display_name text not null,
  avatar_url text,
  score integer not null check (score >= 0),
  reward integer not null check (reward in (100,70,50,30,10)),
  paid_at timestamptz not null default now(),
  primary key (cycle_start, rank),
  unique (cycle_start, profile_id)
);
alter table public.weekly_leaderboard_winners enable row level security;
revoke all on public.weekly_leaderboard_winners from anon, authenticated;

-- Referral rows are created during profile signup, where auth.uid() may be null.
-- Attribute the contribution to the inviter explicitly.
create or replace function public.audit_referral_contribution()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.insert_activity_log(new.referrer_id,'referral.created','referral',new.id::text,
    jsonb_build_object('referred_id',new.referred_id),null);
  return new;
end;
$$;
revoke all on function public.audit_referral_contribution() from public, anon, authenticated;
drop trigger if exists audit_activity on public.referrals;
create trigger audit_referral_contribution after insert on public.referrals
for each row execute function public.audit_referral_contribution();

create or replace function public.get_weekly_leaderboard()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  local_now timestamp := now() at time zone 'Africa/Lagos';
  v_cycle_start date;
  v_featured_cycle date;
  next_reset timestamp;
  payout_at timestamp;
  result jsonb;
begin
  v_cycle_start := local_now::date - extract(dow from local_now)::integer;
  next_reset := v_cycle_start + 7;
  payout_at := v_cycle_start + 6 + time '23:50';
  v_featured_cycle := case when local_now >= payout_at then v_cycle_start else v_cycle_start - 7 end;

  with activity_points as (
    select l.actor_id, l.action, l.created_at,
      case l.action
        when 'post.created' then 10
        when 'post.comment.insert' then 3
        when 'post.liked' then 1
        when 'message.sent' then 1
        when 'friend.request.accepted' then 3
        when 'referral.created' then 15
        else 0
      end as points,
      case l.action
        when 'post.created' then 3
        when 'post.comment.insert' then 10
        when 'post.liked' then 20
        when 'message.sent' then 20
        when 'friend.request.accepted' then 5
        when 'referral.created' then 1
        else 0
      end as daily_cap,
      (l.created_at at time zone 'Africa/Lagos')::date as activity_day
    from public.activity_logs l
    where l.created_at >= v_cycle_start::timestamp at time zone 'Africa/Lagos'
      and l.created_at < payout_at at time zone 'Africa/Lagos'
      and l.actor_id is not null
  ), capped_activity as (
    select *, row_number() over (partition by actor_id, action, activity_day order by created_at, actor_id) as daily_position
    from activity_points where points > 0
  ), scores as (
    select actor_id, sum(points)::integer as score, min(created_at) as first_activity
    from capped_activity
    where daily_position <= daily_cap
    group by actor_id
  ), ranked as (
    select p.id, coalesce(nullif(trim(p.display_name),''),'FUTO Life member') as display_name,
      p.avatar_url, s.score, row_number() over(order by s.score desc, s.first_activity asc, p.id asc)::integer as rank
    from scores s
    join public.profiles p on p.id=s.actor_id
    join auth.users u on u.id=p.id and u.email_confirmed_at is not null
    where not coalesce(p.is_suspended,false)
  ), current_rows as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'rank',rank,'profile_id',id,'display_name',display_name,'avatar_url',avatar_url,'score',score,
      'reward',case rank when 1 then 100 when 2 then 70 when 3 then 50 when 4 then 30 when 5 then 10 end
    ) order by rank),'[]'::jsonb) as rows from ranked where rank <= 50
  ), featured as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'rank',w.rank,'profile_id',w.profile_id,'display_name',w.display_name,'avatar_url',w.avatar_url,
      'score',w.score,'reward',w.reward,'cycle_start',w.cycle_start
    ) order by w.rank),'[]'::jsonb) as rows
    from public.weekly_leaderboard_winners w
    where w.cycle_start=v_featured_cycle
  )
  select jsonb_build_object(
    'week_start',v_cycle_start,'payout_at',payout_at,'resets_at',next_reset,
    'leaderboard',current_rows.rows,'featured_winners',featured.rows
  ) into result from current_rows cross join featured;

  return result;
end;
$$;

create or replace function public.finalize_weekly_leaderboard()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  local_now timestamp := now() at time zone 'Africa/Lagos';
  v_cycle_start date;
  v_payout_at timestamp;
  rewards integer[] := array[100,70,50,30,10];
  awarded integer := 0;
  winner record;
begin
  v_cycle_start := local_now::date - extract(dow from local_now)::integer;
  v_payout_at := v_cycle_start + 6 + time '23:50';
  if local_now < v_payout_at then
    v_cycle_start := v_cycle_start - 7;
    v_payout_at := v_cycle_start + 6 + time '23:50';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('weekly-leaderboard:'||v_cycle_start::text,0));
  if exists(select 1 from public.weekly_leaderboard_winners where weekly_leaderboard_winners.cycle_start=v_cycle_start) then
    return 0;
  end if;

  for winner in
    with activity_points as (
      select l.actor_id,l.action,l.created_at,
        case l.action when 'post.created' then 10 when 'post.comment.insert' then 3 when 'post.liked' then 1
          when 'message.sent' then 1 when 'friend.request.accepted' then 3 when 'referral.created' then 15 else 0 end as points,
        case l.action when 'post.created' then 3 when 'post.comment.insert' then 10 when 'post.liked' then 20
          when 'message.sent' then 20 when 'friend.request.accepted' then 5 when 'referral.created' then 1 else 0 end as daily_cap,
        (l.created_at at time zone 'Africa/Lagos')::date as activity_day
      from public.activity_logs l
      where l.created_at >= v_cycle_start::timestamp at time zone 'Africa/Lagos'
        and l.created_at < v_payout_at at time zone 'Africa/Lagos' and l.actor_id is not null
    ), capped_activity as (
      select *,row_number() over(partition by actor_id,action,activity_day order by created_at,actor_id) as daily_position
      from activity_points where points>0
    ), scores as (
      select actor_id,sum(points)::integer as score,min(created_at) as first_activity
      from capped_activity where daily_position<=daily_cap group by actor_id
    )
    select p.id,coalesce(nullif(trim(p.display_name),''),'FUTO Life member') as display_name,p.avatar_url,
      s.score,row_number() over(order by s.score desc,s.first_activity asc,p.id asc)::integer as rank
    from scores s join public.profiles p on p.id=s.actor_id
    join auth.users u on u.id=p.id and u.email_confirmed_at is not null
    where not coalesce(p.is_suspended,false)
    order by rank limit 5
  loop
    insert into public.weekly_leaderboard_winners(cycle_start,profile_id,rank,display_name,avatar_url,score,reward)
      values(v_cycle_start,winner.id,winner.rank,winner.display_name,winner.avatar_url,winner.score,rewards[winner.rank]);
    insert into public.game_wallet_ledger(profile_id,coins_delta,xp_delta,entry_type,source_id,idempotency_key,metadata)
      values(winner.id,rewards[winner.rank],0,'leaderboard_reward',v_cycle_start::text,
        'leaderboard:'||v_cycle_start::text||':'||winner.rank,
        jsonb_build_object('cycle_start',v_cycle_start,'rank',winner.rank,'score',winner.score));
    awarded := awarded + 1;
  end loop;
  return awarded;
end;
$$;

revoke all on function public.get_weekly_leaderboard() from public;
grant execute on function public.get_weekly_leaderboard() to anon, authenticated;
revoke all on function public.finalize_weekly_leaderboard() from public, anon, authenticated;

-- Supabase pg_cron uses UTC by default; 22:50 UTC Saturday is 23:50 in Lagos.
create extension if not exists pg_cron with schema pg_catalog;
select cron.unschedule(jobid) from cron.job where jobname='futolife-weekly-leaderboard-payout';
select cron.schedule(
  'futolife-weekly-leaderboard-payout',
  '50 22 * * 6',
  'select public.finalize_weekly_leaderboard();'
);
