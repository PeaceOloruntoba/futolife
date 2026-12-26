create table public.study_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  course_code text not null default '' check (char_length(course_code) <= 20),
  department text not null check (char_length(department) between 2 and 80),
  level integer not null check (level between 100 and 700 and level % 100 = 0),
  max_students integer not null check (max_students between 2 and 100),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create table public.study_room_members (
  room_id uuid not null references public.study_rooms(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, profile_id)
);
create index study_room_members_profile_idx on public.study_room_members(profile_id);
alter table public.study_rooms enable row level security;
alter table public.study_room_members enable row level security;

create function public.list_study_rooms()
returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object(
    'member_count',(select count(*) from public.study_room_members m where m.room_id=r.id),
    'joined',exists(select 1 from public.study_room_members m where m.room_id=r.id and m.profile_id=auth.uid())
  ) order by r.created_at desc),'[]'::jsonb)
  from public.study_rooms r where r.closed_at is null and auth.uid() is not null
$$;

create function public.create_study_room(p_title text,p_course_code text,p_department text,p_level integer,p_max_students integer)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid; v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'Sign in to create a room.'; end if;
  insert into public.study_rooms(owner_id,title,course_code,department,level,max_students)
  values(v_user,trim(p_title),upper(trim(coalesce(p_course_code,''))),trim(p_department),p_level,p_max_students)
  returning id into v_id;
  insert into public.study_room_members(room_id,profile_id) values(v_id,v_user);
  return v_id;
end $$;

create function public.join_study_room(p_room_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.study_rooms%rowtype; v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'Sign in to join a room.'; end if;
  select * into v_room from public.study_rooms where id=p_room_id for update;
  if not found or v_room.closed_at is not null then raise exception 'This room is closed.'; end if;
  if exists(select 1 from public.study_room_members where room_id=p_room_id and profile_id=v_user) then return; end if;
  if (select count(*) from public.study_room_members where room_id=p_room_id)>=v_room.max_students then
    raise exception 'This room is full.';
  end if;
  insert into public.study_room_members(room_id,profile_id) values(p_room_id,v_user);
end $$;

create function public.leave_study_room(p_room_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from public.study_rooms where id=p_room_id for update;
  if v_owner=auth.uid() then raise exception 'The room creator can close the room.'; end if;
  delete from public.study_room_members where room_id=p_room_id and profile_id=auth.uid();
end $$;

create function public.close_study_room(p_room_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  update public.study_rooms set closed_at=now() where id=p_room_id and owner_id=auth.uid();
  if not found then raise exception 'Only the creator can close this room.'; end if;
  update public.study_calls set status='ended',ended_at=now() where study_room_id=p_room_id and status<>'ended';
  update public.study_call_participants set left_at=coalesce(left_at,now())
    where call_id in (select id from public.study_calls where study_room_id=p_room_id);
end $$;

alter table public.study_calls add column study_room_id uuid references public.study_rooms(id) on delete cascade;
alter table public.study_calls drop constraint study_calls_check;
alter table public.study_calls add constraint study_calls_context_check
  check (num_nonnulls(conversation_id,squad_id,study_room_id)=1);
create unique index study_calls_live_room on public.study_calls(study_room_id)
  where study_room_id is not null and status in ('ringing','active');

create function public.create_room_study_call(p_room_id uuid,p_media_kind text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_call uuid; v_name text;
begin
  if v_user is null or not exists(select 1 from public.study_room_members where room_id=p_room_id and profile_id=v_user)
    then raise exception 'Join the room before starting a call.'; end if;
  perform 1 from public.study_rooms where id=p_room_id and closed_at is null for update;
  if not found then raise exception 'This room is closed.'; end if;
  if p_media_kind not in ('audio','video') then raise exception 'Unsupported call type.'; end if;
  update public.study_calls c set status='ended',ended_at=now()
    where c.study_room_id=p_room_id and c.status<>'ended' and not exists(
      select 1 from public.study_call_participants p where p.call_id=c.id and p.left_at is null and p.last_seen_at>now()-interval '90 seconds');
  select id into v_call from public.study_calls where study_room_id=p_room_id and status in ('ringing','active');
  if found then
    insert into public.study_call_invitations(call_id,profile_id) values(v_call,v_user) on conflict do nothing;
    return v_call;
  end if;
  insert into public.study_calls(study_room_id,created_by,media_kind,status) values(p_room_id,v_user,p_media_kind,'active') returning id into v_call;
  insert into public.study_call_participants(call_id,profile_id) values(v_call,v_user);
  insert into public.study_call_invitations(call_id,profile_id)
    select v_call,profile_id from public.study_room_members where room_id=p_room_id and profile_id<>v_user;
  select display_name into v_name from public.profiles where id=v_user;
  insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id)
    select profile_id,v_user,coalesce(v_name,'FUTO Life member'),'call_invite','Incoming ' || p_media_kind || ' call',
      coalesce(v_name,'A member') || ' started a room call.','/calls/' || v_call::text,v_call
    from public.study_call_invitations where call_id=v_call;
  return v_call;
exception when unique_violation then raise exception 'A call is already active in this room.';
end $$;

create function public.get_study_room(p_room_id uuid)
returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
  select to_jsonb(r) || jsonb_build_object(
    'joined',exists(select 1 from public.study_room_members m where m.room_id=r.id and m.profile_id=auth.uid()),
    'members',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name) order by m.joined_at)
      from public.study_room_members m join public.profiles p on p.id=m.profile_id where m.room_id=r.id),'[]'::jsonb),
    'active_call_id',(select c.id from public.study_calls c where c.study_room_id=r.id and c.status in ('ringing','active')
      and exists(select 1 from public.study_call_participants p where p.call_id=c.id and p.left_at is null and p.last_seen_at>now()-interval '90 seconds') limit 1)
  ) from public.study_rooms r where r.id=p_room_id and r.closed_at is null and auth.uid() is not null
$$;

create function public.list_study_squad_directory()
returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'description',s.description,
    'member_count',(select count(*) from public.study_squad_members m where m.squad_id=s.id),
    'joined',exists(select 1 from public.study_squad_members m where m.squad_id=s.id and m.profile_id=auth.uid()),
    'pending',exists(select 1 from public.study_squad_join_requests j where j.squad_id=s.id and j.profile_id=auth.uid() and j.status='pending')
  ) order by s.created_at desc),'[]'::jsonb)
  from public.study_squads s where auth.uid() is not null
$$;

create function public.request_study_squad_join(p_squad_id uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_code text;
begin
  select invite_code into v_code from public.study_squads where id=p_squad_id;
  if not found then raise exception 'Squad not found.'; end if;
  return public.join_study_squad(v_code);
end $$;

create function public.start_study_squad_call(p_squad_id uuid,p_media_kind text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_call uuid; v_user uuid:=auth.uid();
begin
  if v_user is null or not public.is_study_squad_member(p_squad_id,v_user) then
    raise exception 'Join this squad before starting a call.';
  end if;
  perform 1 from public.study_squads where id=p_squad_id for update;
  perform public.expire_stale_study_calls(null,p_squad_id);
  select id into v_call from public.study_calls where squad_id=p_squad_id and status in ('ringing','active');
  if found then
    insert into public.study_call_invitations(call_id,profile_id) values(v_call,v_user) on conflict do nothing;
    return v_call;
  end if;
  return public.create_study_call(null,p_squad_id,p_media_kind);
end $$;

revoke all on function public.list_study_rooms(), public.create_study_room(text,text,text,integer,integer),
  public.join_study_room(uuid), public.leave_study_room(uuid), public.close_study_room(uuid),
  public.create_room_study_call(uuid,text), public.get_study_room(uuid), public.list_study_squad_directory(),
  public.request_study_squad_join(uuid), public.start_study_squad_call(uuid,text) from public,anon;
grant execute on function public.list_study_rooms(), public.create_study_room(text,text,text,integer,integer),
  public.join_study_room(uuid), public.leave_study_room(uuid), public.close_study_room(uuid),
  public.create_room_study_call(uuid,text), public.get_study_room(uuid), public.list_study_squad_directory(),
  public.request_study_squad_join(uuid), public.start_study_squad_call(uuid,text) to authenticated;
