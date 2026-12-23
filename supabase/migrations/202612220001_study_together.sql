create table if not exists public.study_squads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 240),
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.study_squad_members (
  squad_id uuid not null references public.study_squads(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  sharing_enabled boolean not null default false,
  joined_at timestamptz not null default now(), primary key (squad_id, profile_id)
);
create table if not exists public.study_squad_goals (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.study_squads(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  due_on date, created_at timestamptz not null default now(), archived_at timestamptz
);
create table if not exists public.study_squad_goal_completions (
  goal_id uuid not null references public.study_squad_goals(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  completed_at timestamptz not null default now(), primary key (goal_id, profile_id)
);
create table if not exists public.study_focus_sessions (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.study_squads(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(), ended_at timestamptz,
  duration_minutes smallint,
  check ((ended_at is null and duration_minutes is null) or (ended_at is not null and duration_minutes between 1 and 180))
);
create unique index if not exists study_focus_one_active_per_profile on public.study_focus_sessions(profile_id) where ended_at is null;
create index if not exists study_focus_sessions_squad_started_idx on public.study_focus_sessions(squad_id, started_at desc);

alter table public.study_squads enable row level security;
alter table public.study_squad_members enable row level security;
alter table public.study_squad_goals enable row level security;
alter table public.study_squad_goal_completions enable row level security;
alter table public.study_focus_sessions enable row level security;
alter table public.notifications drop constraint if exists notifications_notification_type_check;
alter table public.notifications add constraint notifications_notification_type_check
  check (notification_type in ('friend_request','friend_accepted','message','study_nudge'));

create or replace function public.is_study_squad_member(p_squad_id uuid, p_profile_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.study_squad_members where squad_id = p_squad_id and profile_id = p_profile_id)
$$;
create or replace function public.is_study_squad_member(p_squad_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_study_squad_member(p_squad_id, auth.uid())
$$;
drop policy if exists study_squads_member_read on public.study_squads;
create policy study_squads_member_read on public.study_squads for select to authenticated using (public.is_study_squad_member(id));
drop policy if exists study_squad_members_member_read on public.study_squad_members;
create policy study_squad_members_member_read on public.study_squad_members for select to authenticated using (public.is_study_squad_member(squad_id));
drop policy if exists study_squad_goals_member_read on public.study_squad_goals;
create policy study_squad_goals_member_read on public.study_squad_goals for select to authenticated using (public.is_study_squad_member(squad_id));
drop policy if exists study_squad_goal_completions_member_read on public.study_squad_goal_completions;
create policy study_squad_goal_completions_member_read on public.study_squad_goal_completions for select to authenticated using (exists(select 1 from public.study_squad_goals g where g.id = goal_id and public.is_study_squad_member(g.squad_id)));
drop policy if exists study_focus_sessions_member_read on public.study_focus_sessions;
create policy study_focus_sessions_member_read on public.study_focus_sessions for select to authenticated using (public.is_study_squad_member(squad_id));

create or replace function public.create_study_squad(p_name text, p_description text default '') returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid := auth.uid(); v_id uuid;
begin
  if v_user is null then raise exception 'Sign in to create a study squad.'; end if;
  if char_length(trim(coalesce(p_name,''))) not between 2 and 60 then raise exception 'Squad name must be 2 to 60 characters.'; end if;
  if char_length(coalesce(p_description,'')) > 240 then raise exception 'Description is too long.'; end if;
  insert into public.study_squads(name,description,owner_id) values(trim(p_name),trim(coalesce(p_description,'')),v_user) returning id into v_id;
  insert into public.study_squad_members(squad_id,profile_id) values(v_id,v_user); return v_id;
end $$;

create or replace function public.join_study_squad(p_invite_code text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid := auth.uid(); v_squad public.study_squads%rowtype;
begin
  if v_user is null then raise exception 'Sign in to join a study squad.'; end if;
  select * into v_squad from public.study_squads where invite_code = upper(trim(coalesce(p_invite_code,''))) for update;
  if not found then raise exception 'That invite code was not found.'; end if;
  if exists(select 1 from public.study_squad_members where squad_id=v_squad.id and profile_id=v_user) then return v_squad.id; end if;
  if (select count(*) from public.study_squad_members where squad_id=v_squad.id) >= 20 then raise exception 'This squad has reached its 20 member limit.'; end if;
  insert into public.study_squad_members(squad_id,profile_id) values(v_squad.id,v_user); return v_squad.id;
end $$;

create or replace function public.leave_study_squad(p_squad_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_owner uuid; v_count integer; v_user uuid := auth.uid();
begin
  select owner_id into v_owner from public.study_squads where id=p_squad_id for update;
  if v_user is null or v_owner is null or not public.is_study_squad_member(p_squad_id,v_user) then raise exception 'You are not a member of this squad.'; end if;
  select count(*) into v_count from public.study_squad_members where squad_id=p_squad_id;
  if v_owner=v_user and v_count>1 then raise exception 'An owner cannot leave while members remain. Disband the squad or transfer ownership first.'; end if;
  if v_owner=v_user then delete from public.study_squads where id=p_squad_id; else delete from public.study_squad_members where squad_id=p_squad_id and profile_id=v_user; end if;
end $$;

create or replace function public.disband_study_squad(p_squad_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not exists(select 1 from public.study_squads where id=p_squad_id and owner_id=auth.uid()) then raise exception 'Only the squad owner can disband it.'; end if;
  delete from public.study_squads where id=p_squad_id;
end $$;

create or replace function public.nudge_study_squad_member(p_squad_id uuid,p_profile_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_actor uuid := auth.uid(); v_actor_name text;
begin
  if v_actor is null or p_profile_id=v_actor or not public.is_study_squad_member(p_squad_id,v_actor) or not public.is_study_squad_member(p_squad_id,p_profile_id) then
    raise exception 'Choose another member of your study squad.';
  end if;
  if exists(select 1 from public.notifications where actor_id=v_actor and recipient_id=p_profile_id and notification_type='study_nudge' and created_at>now()-interval '1 minute') then
    raise exception 'Give this member a minute before sending another nudge.';
  end if;
  select display_name into v_actor_name from public.profiles where id=v_actor;
  insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id)
  values(p_profile_id,v_actor,coalesce(v_actor_name,'FUTO Life member'),'study_nudge',coalesce(v_actor_name,'A squad member') || ' nudged you.','Open Study squad to respond.','/hub/squads',p_squad_id);
end $$;

create or replace function public.set_study_squad_sharing(p_squad_id uuid,p_enabled boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_study_squad_member(p_squad_id) then raise exception 'You are not a member of this squad.'; end if;
  update public.study_squad_members set sharing_enabled=p_enabled where squad_id=p_squad_id and profile_id=auth.uid();
end $$;

create or replace function public.create_study_squad_goal(p_squad_id uuid,p_title text,p_due_on date default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if auth.uid() is null or not public.is_study_squad_member(p_squad_id) then raise exception 'Join this squad before adding a goal.'; end if;
  if char_length(trim(coalesce(p_title,''))) not between 2 and 160 then raise exception 'Goal must be 2 to 160 characters.'; end if;
  insert into public.study_squad_goals(squad_id,created_by,title,due_on) values(p_squad_id,auth.uid(),trim(p_title),p_due_on) returning id into v_id; return v_id;
end $$;

create or replace function public.set_study_squad_goal_done(p_goal_id uuid,p_done boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_squad uuid;
begin
  select squad_id into v_squad from public.study_squad_goals where id=p_goal_id and archived_at is null;
  if v_squad is null or auth.uid() is null or not public.is_study_squad_member(v_squad) then raise exception 'Goal unavailable.'; end if;
  if p_done then insert into public.study_squad_goal_completions(goal_id,profile_id) values(p_goal_id,auth.uid()) on conflict do nothing;
  else delete from public.study_squad_goal_completions where goal_id=p_goal_id and profile_id=auth.uid(); end if;
end $$;

create or replace function public.start_study_focus(p_squad_id uuid) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if auth.uid() is null or not public.is_study_squad_member(p_squad_id) then raise exception 'Join this squad before starting a focus session.'; end if;
  update public.study_focus_sessions set ended_at=started_at+interval '3 hours',duration_minutes=180 where profile_id=auth.uid() and ended_at is null and started_at<now()-interval '3 hours';
  insert into public.study_focus_sessions(squad_id,profile_id) values(p_squad_id,auth.uid()) returning id into v_id; return v_id;
exception when unique_violation then raise exception 'Finish your active focus session before starting another.';
end $$;

create or replace function public.finish_study_focus(p_session_id uuid) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_started timestamptz; v_minutes integer;
begin
  select started_at into v_started from public.study_focus_sessions where id=p_session_id and profile_id=auth.uid() and ended_at is null for update;
  if v_started is null then raise exception 'Active focus session not found.'; end if;
  v_minutes := least(180,floor(extract(epoch from (now()-v_started))/60)::integer);
  if v_minutes<1 then raise exception 'Focus for at least one minute before finishing.'; end if;
  update public.study_focus_sessions set ended_at=now(),duration_minutes=v_minutes where id=p_session_id; return v_minutes;
end $$;

create or replace function public.get_study_together_state() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_user uuid := auth.uid(); v_today timestamptz := date_trunc('day',now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos'; v_week timestamptz := date_trunc('week',now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos'; v_result jsonb;
begin
  if v_user is null then raise exception 'Sign in to use Study Together.'; end if;
  select jsonb_build_object('current_profile_id',v_user,'squads',coalesce(jsonb_agg(jsonb_build_object(
    'id',s.id,'name',s.name,'description',s.description,'invite_code',s.invite_code,'is_owner',s.owner_id=v_user,'sharing_enabled',mine.sharing_enabled,
    'members',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'avatar_url',p.avatar_url,'sharing_enabled',m.sharing_enabled,'is_owner',p.id=s.owner_id,
      'today_minutes',case when m.profile_id=v_user or m.sharing_enabled then coalesce((select sum(f.duration_minutes) from public.study_focus_sessions f where f.squad_id=s.id and f.profile_id=m.profile_id and f.started_at>=v_today and f.ended_at is not null),0) else null end,
      'week_minutes',case when m.profile_id=v_user or m.sharing_enabled then coalesce((select sum(f.duration_minutes) from public.study_focus_sessions f where f.squad_id=s.id and f.profile_id=m.profile_id and f.started_at>=v_week and f.ended_at is not null),0) else null end,
      'focus_active',case when m.profile_id=v_user or m.sharing_enabled then exists(select 1 from public.study_focus_sessions f where f.squad_id=s.id and f.profile_id=m.profile_id and f.ended_at is null and f.started_at>now()-interval '3 hours') else null end
    ) order by m.joined_at),'[]'::jsonb) from public.study_squad_members m join public.profiles p on p.id=m.profile_id where m.squad_id=s.id),
    'goals',(select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'title',g.title,'due_on',g.due_on,'created_by',p.display_name,'done_by_me',exists(select 1 from public.study_squad_goal_completions c where c.goal_id=g.id and c.profile_id=v_user),'done_count',(select count(*) from public.study_squad_goal_completions c where c.goal_id=g.id)) order by g.created_at desc),'[]'::jsonb) from public.study_squad_goals g join public.profiles p on p.id=g.created_by where g.squad_id=s.id and g.archived_at is null),
    'active_focus',(select jsonb_build_object('id',f.id,'started_at',f.started_at) from public.study_focus_sessions f where f.profile_id=v_user and f.squad_id=s.id and f.ended_at is null limit 1)
  ) order by s.created_at desc),'[]'::jsonb)) into v_result from public.study_squad_members mine join public.study_squads s on s.id=mine.squad_id where mine.profile_id=v_user;
  return coalesce(v_result,'{"squads":[]}'::jsonb);
end $$;

revoke all on function public.is_study_squad_member(uuid,uuid) from public,anon,authenticated;
revoke all on function public.is_study_squad_member(uuid) from public,anon;
grant execute on function public.is_study_squad_member(uuid) to authenticated;
revoke all on function public.create_study_squad(text,text) from public,anon;
revoke all on function public.join_study_squad(text) from public,anon;
revoke all on function public.leave_study_squad(uuid) from public,anon;
revoke all on function public.disband_study_squad(uuid) from public,anon;
revoke all on function public.nudge_study_squad_member(uuid,uuid) from public,anon;
revoke all on function public.set_study_squad_sharing(uuid,boolean) from public,anon;
revoke all on function public.create_study_squad_goal(uuid,text,date) from public,anon;
revoke all on function public.set_study_squad_goal_done(uuid,boolean) from public,anon;
revoke all on function public.start_study_focus(uuid) from public,anon;
revoke all on function public.finish_study_focus(uuid) from public,anon;
revoke all on function public.get_study_together_state() from public,anon;
grant execute on function public.create_study_squad(text,text) to authenticated;
grant execute on function public.join_study_squad(text) to authenticated;
grant execute on function public.leave_study_squad(uuid) to authenticated;
grant execute on function public.disband_study_squad(uuid) to authenticated;
grant execute on function public.nudge_study_squad_member(uuid,uuid) to authenticated;
grant execute on function public.set_study_squad_sharing(uuid,boolean) to authenticated;
grant execute on function public.create_study_squad_goal(uuid,text,date) to authenticated;
grant execute on function public.set_study_squad_goal_done(uuid,boolean) to authenticated;
grant execute on function public.start_study_focus(uuid) to authenticated;
grant execute on function public.finish_study_focus(uuid) to authenticated;
grant execute on function public.get_study_together_state() to authenticated;
