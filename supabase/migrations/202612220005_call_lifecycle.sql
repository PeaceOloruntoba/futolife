alter table public.study_calls add column if not exists end_reason text;
alter table public.study_call_invitations add column if not exists seen_at timestamptz;
alter table public.study_call_invitations add column if not exists invited_by uuid references public.profiles(id) on delete set null;

create or replace function public.create_study_call(p_conversation_id uuid default null,p_squad_id uuid default null,p_media_kind text default 'video')
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_id uuid; v_name text; v_existing uuid;
begin
  if v_user is null or ((p_conversation_id is null)=(p_squad_id is null)) then
    raise exception 'Choose a chat or squad for this call.';
  end if;
  if p_media_kind not in ('audio','video') then raise exception 'Unsupported call type.'; end if;
  if p_conversation_id is not null then
    if not exists(select 1 from public.conversation_members where conversation_id=p_conversation_id and profile_id=v_user)
      then raise exception 'Join this conversation before calling.'; end if;
  else
    if not public.is_study_squad_member(p_squad_id,v_user) then raise exception 'Join this squad before calling.'; end if;
  end if;
  perform public.expire_stale_study_calls(p_conversation_id,p_squad_id);
  select id into v_existing from public.study_calls where status in ('ringing','active')
    and ((p_conversation_id is not null and conversation_id=p_conversation_id) or (p_squad_id is not null and squad_id=p_squad_id))
    limit 1;
  if found then
    if not exists(select 1 from public.study_call_participants where call_id=v_existing and profile_id=v_user and left_at is null) then
      insert into public.study_call_invitations(call_id,profile_id) values(v_existing,v_user)
        on conflict(call_id,profile_id) do update set status='invited',created_at=now(),seen_at=null
        where public.study_call_invitations.status in ('declined','missed');
    end if;
    return v_existing;
  end if;
  insert into public.study_calls(conversation_id,squad_id,created_by,media_kind,status)
    values(p_conversation_id,p_squad_id,v_user,p_media_kind,'ringing') returning id into v_id;
  insert into public.study_call_participants(call_id,profile_id) values(v_id,v_user);
  if p_conversation_id is not null then
    insert into public.study_call_invitations(call_id,profile_id)
      select v_id,profile_id from public.conversation_members where conversation_id=p_conversation_id and profile_id<>v_user;
  else
    insert into public.study_call_invitations(call_id,profile_id)
      select v_id,profile_id from public.study_squad_members where squad_id=p_squad_id and profile_id<>v_user;
  end if;
  select display_name into v_name from public.profiles where id=v_user;
  insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id)
    select i.profile_id,v_user,coalesce(v_name,'FUTO Life member'),'call_invite','Incoming ' || p_media_kind || ' call',
      coalesce(v_name,'A member') || ' is calling you.','/calls/' || v_id::text,v_id
    from public.study_call_invitations i where i.call_id=v_id;
  return v_id;
exception when unique_violation then raise exception 'A call is already active in this chat or squad.';
end $$;

create or replace function public.expire_stale_study_calls(p_conversation_id uuid,p_squad_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid;
begin
  for v_id in select id from public.study_calls where status in ('ringing','active')
    and ((p_conversation_id is not null and conversation_id=p_conversation_id) or (p_squad_id is not null and squad_id=p_squad_id))
  loop perform public.refresh_study_call_lifecycle(v_id); end loop;
end $$;

create or replace function public.start_study_squad_call(p_squad_id uuid,p_media_kind text)
returns uuid language sql security definer set search_path=public,pg_temp as $$
  select public.create_study_call(null,p_squad_id,p_media_kind)
$$;

create or replace function public.create_room_study_call(p_room_id uuid,p_media_kind text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_call uuid; v_name text;
begin
  if v_user is null or not exists(select 1 from public.study_room_members where room_id=p_room_id and profile_id=v_user)
    then raise exception 'Join the room before starting a call.'; end if;
  perform 1 from public.study_rooms where id=p_room_id and closed_at is null for update;
  if not found then raise exception 'This room is closed.'; end if;
  if p_media_kind not in ('audio','video') then raise exception 'Unsupported call type.'; end if;
  select id into v_call from public.study_calls where study_room_id=p_room_id and status in ('ringing','active');
  if found then
    perform public.refresh_study_call_lifecycle(v_call);
    if exists(select 1 from public.study_calls where id=v_call and status in ('ringing','active')) then
      if not exists(select 1 from public.study_call_participants where call_id=v_call and profile_id=v_user and left_at is null) then
        insert into public.study_call_invitations(call_id,profile_id) values(v_call,v_user)
          on conflict(call_id,profile_id) do update set status='invited',created_at=now(),seen_at=null
          where public.study_call_invitations.status in ('declined','missed');
      end if;
      return v_call;
    end if;
  end if;
  insert into public.study_calls(study_room_id,created_by,media_kind,status)
    values(p_room_id,v_user,p_media_kind,'ringing') returning id into v_call;
  insert into public.study_call_participants(call_id,profile_id) values(v_call,v_user);
  insert into public.study_call_invitations(call_id,profile_id)
    select v_call,profile_id from public.study_room_members where room_id=p_room_id and profile_id<>v_user;
  select display_name into v_name from public.profiles where id=v_user;
  insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id)
    select profile_id,v_user,coalesce(v_name,'FUTO Life member'),'call_invite','Incoming ' || p_media_kind || ' call',
      coalesce(v_name,'A member') || ' is calling you.','/calls/' || v_call::text,v_call
    from public.study_call_invitations where call_id=v_call;
  return v_call;
end $$;

create or replace function public.refresh_study_call_lifecycle(p_call_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_call public.study_calls%rowtype;
begin
  select * into v_call from public.study_calls where id=p_call_id;
  if not found or v_call.status='ended' then return; end if;
  if exists(select 1 from public.study_call_participants where call_id=p_call_id and left_at is null and last_seen_at>now()-interval '90 seconds')
    and not exists(select 1 from public.study_call_invitations where call_id=p_call_id and status='invited' and created_at<now()-interval '45 seconds')
    and (v_call.status='active' or exists(select 1 from public.study_call_invitations where call_id=p_call_id and status='invited')
      or (v_call.created_at>=now()-interval '45 seconds' and not exists(select 1 from public.study_call_invitations where call_id=p_call_id)))
  then return; end if;
  select * into v_call from public.study_calls where id=p_call_id for update;
  if not found or v_call.status='ended' then return; end if;
  update public.study_call_invitations set status='missed'
    where call_id=p_call_id and status='invited' and created_at<now()-interval '45 seconds';
  update public.notifications n set title='Missed ' || v_call.media_kind || ' call',summary='You missed a call.'
    where n.entity_id=p_call_id and n.notification_type='call_invite' and exists(
      select 1 from public.study_call_invitations i where i.call_id=p_call_id and i.profile_id=n.recipient_id and i.status='missed'
    ) and n.title<>'Missed ' || v_call.media_kind || ' call';
  if v_call.status='ringing' and not exists(select 1 from public.study_call_invitations where call_id=p_call_id and status='invited')
    and (v_call.created_at<now()-interval '45 seconds' or exists(select 1 from public.study_call_invitations where call_id=p_call_id)) then
    update public.study_calls set status='ended',ended_at=now(),
      end_reason=case when exists(select 1 from public.study_call_invitations where call_id=p_call_id and status='declined')
        and not exists(select 1 from public.study_call_invitations where call_id=p_call_id and status='missed')
        then 'declined' else 'no_answer' end where id=p_call_id;
    update public.study_call_participants set left_at=coalesce(left_at,now()) where call_id=p_call_id;
  elsif not exists(select 1 from public.study_call_participants where call_id=p_call_id and left_at is null and last_seen_at>now()-interval '90 seconds') then
    update public.study_calls set status='ended',ended_at=now(),end_reason='failed' where id=p_call_id;
  end if;
end $$;

create or replace function public.get_study_call_signals_after(p_call_id uuid,p_since timestamptz default null,p_after_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v_result jsonb;
begin
  if not public.is_study_call_participant(p_call_id) then raise exception 'Join the call first.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'sender_id',s.sender_id,'payload',s.payload,'created_at',s.created_at)
    order by s.created_at,s.id),'[]'::jsonb) into v_result
  from (select id,sender_id,payload,created_at from public.study_call_signals
    where call_id=p_call_id and recipient_id=auth.uid()
      and created_at>=(select joined_at from public.study_call_participants where call_id=p_call_id and profile_id=auth.uid())
      and (p_since is null or (created_at,id)>(p_since,p_after_id))
    order by created_at,id limit 200) s;
  return v_result;
end $$;

alter table public.study_call_invitations drop constraint if exists study_call_invitations_status_check;
alter table public.study_call_invitations add constraint study_call_invitations_status_check
  check(status in ('invited','accepted','declined','missed'));

create or replace function public.join_study_call(p_call_id uuid)
returns text language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_call public.study_calls%rowtype; v_count integer;
begin
  if v_user is null then raise exception 'Sign in to join.'; end if;
  perform public.refresh_study_call_lifecycle(p_call_id);
  select * into v_call from public.study_calls where id=p_call_id for update;
  if not found or v_call.status='ended' then raise exception 'This call has ended.'; end if;
  if v_call.created_by<>v_user and not exists(select 1 from public.study_call_invitations
      where call_id=p_call_id and profile_id=v_user and status in ('invited','accepted')) then
    raise exception 'You were not invited to this call.';
  end if;
  update public.study_call_participants set left_at=now() where call_id=p_call_id and left_at is null and last_seen_at<now()-interval '90 seconds';
  select count(*) into v_count from public.study_call_participants where call_id=p_call_id and left_at is null and profile_id<>v_user;
  if v_count>=12 then raise exception 'This call is full.'; end if;
  update public.study_call_invitations set status='accepted' where call_id=p_call_id and profile_id=v_user;
  insert into public.study_call_participants(call_id,profile_id) values(p_call_id,v_user)
    on conflict(call_id,profile_id) do update set joined_at=now(),last_seen_at=now(),left_at=null;
  if v_count>0 or not exists(select 1 from public.study_call_invitations where call_id=p_call_id) then
    update public.study_calls set status='active' where id=p_call_id;
  end if;
  return v_call.room_name;
end $$;

create or replace function public.get_call_session(p_call_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_state jsonb; v_user uuid:=auth.uid(); v_extra jsonb;
begin
  v_state:=public.get_study_call_state(p_call_id);
  if v_state is null then return null; end if;
  perform public.refresh_study_call_lifecycle(p_call_id);
  v_state:=public.get_study_call_state(p_call_id);
  select jsonb_build_object('end_reason',c.end_reason,'invitation_status',i.status,
    'ringing_seen',exists(select 1 from public.study_call_invitations x where x.call_id=c.id and x.seen_at is not null),
    'caller',(select jsonb_build_object('id',p.id,'name',p.display_name,'avatar_url',p.avatar_url)
      from public.profiles p where p.id=coalesce(i.invited_by,c.created_by)),
    'invitees',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'avatar_url',p.avatar_url,'status',x.status))
      from public.study_call_invitations x join public.profiles p on p.id=x.profile_id where x.call_id=c.id),'[]'::jsonb))
    into v_extra from public.study_calls c left join public.study_call_invitations i on i.call_id=c.id and i.profile_id=v_user where c.id=p_call_id;
  return v_state || v_extra;
end $$;

create or replace function public.get_incoming_study_call()
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid; v_result jsonb; v_expired uuid;
begin
  if auth.uid() is null then return null; end if;
  for v_expired in select i.call_id from public.study_call_invitations i join public.study_calls c on c.id=i.call_id
    where i.profile_id=auth.uid() and i.status='invited' and i.created_at<=now()-interval '45 seconds'
      and c.status in ('ringing','active') loop
    perform public.refresh_study_call_lifecycle(v_expired);
  end loop;
  select i.call_id into v_id from public.study_call_invitations i join public.study_calls c on c.id=i.call_id
    where i.profile_id=auth.uid() and i.status='invited' and i.created_at>now()-interval '45 seconds'
      and c.created_by<>auth.uid() and not exists(
        select 1 from public.study_call_participants p where p.call_id=c.id and p.profile_id=auth.uid() and p.left_at is null
      )
      and c.status in ('ringing','active') order by i.created_at desc limit 1;
  if v_id is null then return null; end if;
  update public.study_call_invitations set seen_at=now() where call_id=v_id and profile_id=auth.uid() and seen_at is null;
  select jsonb_build_object('id',c.id,'media_kind',c.media_kind,'name',p.display_name,'avatar_url',p.avatar_url)
    into v_result from public.study_calls c join public.study_call_invitations i on i.call_id=c.id and i.profile_id=auth.uid()
    join public.profiles p on p.id=coalesce(i.invited_by,c.created_by) where c.id=v_id;
  return v_result;
end $$;

create or replace function public.fail_study_call(p_call_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  update public.study_calls set status='ended',ended_at=now(),end_reason='failed'
    where id=p_call_id and created_by=auth.uid() and status='ringing';
  if found then
    update public.study_call_participants set left_at=coalesce(left_at,now()) where call_id=p_call_id;
  end if;
end $$;

create or replace function public.decline_study_call(p_call_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  update public.study_call_invitations set status='declined' where call_id=p_call_id and profile_id=auth.uid() and status='invited';
  if not found then raise exception 'Call invite not found.'; end if;
  perform public.refresh_study_call_lifecycle(p_call_id);
end $$;

create or replace function public.end_study_call(p_call_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not exists(select 1 from public.study_calls where id=p_call_id and created_by=auth.uid()) then raise exception 'Only the host can end this call for everyone.'; end if;
  update public.study_calls set status='ended',ended_at=now(),end_reason='ended' where id=p_call_id and status<>'ended';
  update public.study_call_participants set left_at=coalesce(left_at,now()) where call_id=p_call_id;
end $$;

create or replace function public.leave_study_call(p_call_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_call public.study_calls%rowtype; v_remaining integer;
begin
  select * into v_call from public.study_calls where id=p_call_id for update;
  update public.study_call_participants set left_at=now() where call_id=p_call_id and profile_id=auth.uid() and left_at is null;
  if not found then raise exception 'You are not in this call.'; end if;
  select count(*) into v_remaining from public.study_call_participants
    where call_id=p_call_id and left_at is null and last_seen_at>now()-interval '90 seconds';
  if v_remaining=0 or (v_call.status='active' and v_remaining=1 and exists(
    select 1 from public.conversations where id=v_call.conversation_id and kind='direct'
  ) and not exists(select 1 from public.study_call_invitations where call_id=p_call_id and invited_by is not null and status='accepted')) then
    update public.study_calls set status='ended',ended_at=now(),end_reason='ended' where id=p_call_id and status<>'ended';
    update public.study_call_participants set left_at=coalesce(left_at,now()) where call_id=p_call_id;
  end if;
end $$;

create or replace function public.list_study_call_friends(p_call_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v_result jsonb;
begin
  if not public.is_study_call_participant(p_call_id) then raise exception 'Join the call first.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'avatar_url',p.avatar_url) order by p.display_name),'[]'::jsonb)
    into v_result from public.profiles p where p.id in (
      select case when requester_id=auth.uid() then addressee_id else requester_id end from public.friendships
      where status='accepted' and (requester_id=auth.uid() or addressee_id=auth.uid())
    ) and not exists(select 1 from public.study_call_participants x where x.call_id=p_call_id and x.profile_id=p.id and x.left_at is null)
      and not exists(select 1 from public.study_call_invitations i where i.call_id=p_call_id and i.profile_id=p.id and i.status in ('invited','accepted'));
  return v_result;
end $$;

create or replace function public.invite_study_call_friend(p_call_id uuid,p_friend_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_name text; v_kind text;
begin
  perform 1 from public.study_calls where id=p_call_id and status in ('ringing','active') for update;
  if not found or not public.is_study_call_participant(p_call_id) then raise exception 'Join the call first.'; end if;
  if not exists(select 1 from public.friendships where status='accepted' and
    ((requester_id=auth.uid() and addressee_id=p_friend_id) or (addressee_id=auth.uid() and requester_id=p_friend_id)))
    then raise exception 'Choose a friend from your list.'; end if;
  if (select count(*) from public.study_call_participants where call_id=p_call_id and left_at is null and last_seen_at>now()-interval '90 seconds')>=12
    then raise exception 'This call is full.'; end if;
  if exists(select 1 from public.study_call_participants where call_id=p_call_id and profile_id=p_friend_id and left_at is null)
    then raise exception 'This friend is already in the call.'; end if;
  insert into public.study_call_invitations(call_id,profile_id,status,created_at,seen_at,invited_by) values(p_call_id,p_friend_id,'invited',now(),null,auth.uid())
    on conflict(call_id,profile_id) do update set status='invited',created_at=now(),seen_at=null,invited_by=auth.uid();
  select display_name into v_name from public.profiles where id=auth.uid();
  select media_kind into v_kind from public.study_calls where id=p_call_id;
  insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id)
    values(p_friend_id,auth.uid(),coalesce(v_name,'FUTO Life member'),'call_invite','Incoming ' || v_kind || ' call',
      coalesce(v_name,'A friend') || ' invited you to a call.','/calls/' || p_call_id::text,p_call_id);
end $$;

revoke all on function public.refresh_study_call_lifecycle(uuid) from public,anon,authenticated;
revoke all on function public.get_call_session(uuid),public.get_incoming_study_call(),public.list_study_call_friends(uuid),public.invite_study_call_friend(uuid,uuid),public.get_study_call_signals_after(uuid,timestamptz,uuid),public.fail_study_call(uuid) from public,anon;
grant execute on function public.get_call_session(uuid),public.get_incoming_study_call(),public.list_study_call_friends(uuid),public.invite_study_call_friend(uuid,uuid),public.get_study_call_signals_after(uuid,timestamptz,uuid),public.fail_study_call(uuid) to authenticated;

notify pgrst, 'reload schema';
