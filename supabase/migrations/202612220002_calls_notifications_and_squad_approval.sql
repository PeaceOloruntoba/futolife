alter table public.notifications drop constraint if exists notifications_notification_type_check;
alter table public.notifications add constraint notifications_notification_type_check check (notification_type in ('friend_request','friend_accepted','message','study_nudge','squad_join_request','squad_join_approved','call_invite'));
drop policy if exists notifications_recipient_read on public.notifications;
create policy notifications_recipient_read on public.notifications for select to authenticated using (recipient_id=auth.uid());
drop policy if exists notifications_recipient_update on public.notifications;
create policy notifications_recipient_update on public.notifications for update to authenticated using (recipient_id=auth.uid()) with check (recipient_id=auth.uid());

create table if not exists public.notification_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  friend_requests boolean not null default true,
  chats boolean not null default true,
  calls boolean not null default true,
  squad_activity boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
drop policy if exists notification_preferences_own on public.notification_preferences;
create policy notification_preferences_own on public.notification_preferences for all to authenticated using (profile_id=auth.uid()) with check (profile_id=auth.uid());

create table if not exists public.web_push_subscriptions (
  id uuid primary key default gen_random_uuid(), profile_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique, p256dh text not null, auth text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists web_push_subscriptions_profile_idx on public.web_push_subscriptions(profile_id);
alter table public.web_push_subscriptions enable row level security;
drop policy if exists web_push_subscriptions_own on public.web_push_subscriptions;
create policy web_push_subscriptions_own on public.web_push_subscriptions for all to authenticated using (profile_id=auth.uid()) with check (profile_id=auth.uid());
create table if not exists public.notification_push_deliveries (
  notification_id uuid not null references public.notifications(id) on delete cascade,
  subscription_id uuid not null references public.web_push_subscriptions(id) on delete cascade,
  delivered_at timestamptz not null default now(), primary key(notification_id,subscription_id)
);
alter table public.notification_push_deliveries enable row level security;

create table if not exists public.study_squad_join_requests (
  id uuid primary key default gen_random_uuid(), squad_id uuid not null references public.study_squads(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','approved','declined','cancelled')),
  created_at timestamptz not null default now(), reviewed_at timestamptz
);
create unique index if not exists study_squad_one_pending_request on public.study_squad_join_requests(squad_id,profile_id) where status='pending';
alter table public.study_squad_join_requests enable row level security;
drop policy if exists study_squad_join_requests_participants_read on public.study_squad_join_requests;
create policy study_squad_join_requests_participants_read on public.study_squad_join_requests for select to authenticated using (profile_id=auth.uid() or public.is_study_squad_member(squad_id));

create or replace function public.join_study_squad(p_invite_code text) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_squad public.study_squads%rowtype; v_id uuid; v_name text;
begin
  if v_user is null then raise exception 'Sign in to request squad access.'; end if;
  select * into v_squad from public.study_squads where invite_code=upper(trim(coalesce(p_invite_code,''))) for update;
  if not found then raise exception 'That invite code was not found.'; end if;
  if public.is_study_squad_member(v_squad.id,v_user) then raise exception 'You are already a member of this squad.'; end if;
  select id into v_id from public.study_squad_join_requests where squad_id=v_squad.id and profile_id=v_user and status='pending';
  if v_id is not null then return v_id; end if;
  if (select count(*) from public.study_squad_members where squad_id=v_squad.id)>=20 then raise exception 'This squad has reached its 20 member limit.'; end if;
  insert into public.study_squad_join_requests(squad_id,profile_id) values(v_squad.id,v_user) returning id into v_id;
  select display_name into v_name from public.profiles where id=v_user;
  insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id)
    values(v_squad.owner_id,v_user,coalesce(v_name,'FUTO Life member'),'squad_join_request','Study squad join request',coalesce(v_name,'A member') || ' wants to join ' || v_squad.name || '.','/hub/squads',v_id);
  return v_id;
end $$;

create or replace function public.review_study_squad_join_request(p_request_id uuid,p_approve boolean) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_request public.study_squad_join_requests%rowtype; v_owner uuid; v_count integer; v_name text; v_squad_name text;
begin
  select * into v_request from public.study_squad_join_requests where id=p_request_id for update;
  if not found then raise exception 'Join request not found.'; end if;
  select owner_id,name into v_owner,v_squad_name from public.study_squads where id=v_request.squad_id for update;
  if v_owner is distinct from auth.uid() then raise exception 'Only the squad owner can review requests.'; end if;
  if v_request.status<>'pending' then raise exception 'This request has already been reviewed.'; end if;
  if p_approve then
    select count(*) into v_count from public.study_squad_members where squad_id=v_request.squad_id;
    if v_count>=20 then raise exception 'This squad has reached its 20 member limit.'; end if;
    insert into public.study_squad_members(squad_id,profile_id) values(v_request.squad_id,v_request.profile_id) on conflict do nothing;
    update public.study_squad_join_requests set status='approved',reviewed_at=now() where id=p_request_id;
  else update public.study_squad_join_requests set status='declined',reviewed_at=now() where id=p_request_id; end if;
  select display_name into v_name from public.profiles where id=auth.uid();
  insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id)
    values(v_request.profile_id,auth.uid(),coalesce(v_name,'FUTO Life member'),'squad_join_approved',case when p_approve then 'Squad request approved' else 'Squad request declined' end,
      case when p_approve then 'You joined ' || v_squad_name || '.' else 'Your request to join ' || v_squad_name || ' was declined.' end,'/hub/squads',p_request_id);
end $$;

create or replace function public.get_study_squad_join_requests() returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$ declare v_user uuid:=auth.uid(); v_rows jsonb; begin if v_user is null then raise exception 'Sign in to view squad requests.'; end if; select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'squad_id',r.squad_id,'squad_name',s.name,'profile_id',r.profile_id,'display_name',p.display_name,'created_at',r.created_at) order by r.created_at),'[]'::jsonb) into v_rows from public.study_squad_join_requests r join public.study_squads s on s.id=r.squad_id join public.profiles p on p.id=r.profile_id where r.status='pending' and s.owner_id=v_user; return v_rows; end $$;

create table if not exists public.study_calls (
  id uuid primary key default gen_random_uuid(), conversation_id uuid references public.conversations(id) on delete cascade,
  squad_id uuid references public.study_squads(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  room_name text not null unique default ('fl-' || replace(gen_random_uuid()::text,'-','')),
  media_kind text not null default 'video' check(media_kind in ('audio','video')),
  status text not null default 'ringing' check(status in ('ringing','active','ended')),
  created_at timestamptz not null default now(), ended_at timestamptz,
  check ((conversation_id is null) <> (squad_id is null))
);
create unique index if not exists study_calls_live_conversation on public.study_calls(conversation_id) where conversation_id is not null and status in ('ringing','active');
create unique index if not exists study_calls_live_squad on public.study_calls(squad_id) where squad_id is not null and status in ('ringing','active');
create table if not exists public.study_call_invitations (
  call_id uuid not null references public.study_calls(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'invited' check(status in ('invited','accepted','declined')),
  created_at timestamptz not null default now(), primary key(call_id,profile_id)
);
create table if not exists public.study_call_participants (
  call_id uuid not null references public.study_calls(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(), left_at timestamptz,
  primary key(call_id,profile_id)
);
alter table public.study_call_participants add column if not exists last_seen_at timestamptz not null default now();
alter table public.study_calls enable row level security;
alter table public.study_call_invitations enable row level security;
alter table public.study_call_participants enable row level security;
create or replace function public.is_study_call_participant(p_call_id uuid,p_profile_id uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from public.study_call_participants where call_id=p_call_id and profile_id=p_profile_id and left_at is null and last_seen_at>now()-interval '90 seconds') $$;
create or replace function public.is_study_call_participant(p_call_id uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select public.is_study_call_participant(p_call_id,auth.uid()) $$;
drop policy if exists study_calls_participant_read on public.study_calls;
create policy study_calls_participant_read on public.study_calls for select to authenticated using (
  public.is_study_call_participant(id) or
  exists(select 1 from public.study_call_invitations i where i.call_id=id and i.profile_id=auth.uid())
);
drop policy if exists study_call_invitations_own_read on public.study_call_invitations;
create policy study_call_invitations_own_read on public.study_call_invitations for select to authenticated using(profile_id=auth.uid());
drop policy if exists study_call_participants_member_read on public.study_call_participants;
create policy study_call_participants_member_read on public.study_call_participants for select to authenticated using (
  profile_id=auth.uid() or public.is_study_call_participant(call_id)
);

create table if not exists public.study_call_signals (
  id uuid primary key default gen_random_uuid(), call_id uuid not null references public.study_calls(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  payload jsonb not null check(pg_column_size(payload)<=20000),
  created_at timestamptz not null default now()
);
create index if not exists study_call_signals_inbox_idx on public.study_call_signals(call_id,recipient_id,created_at desc);
alter table public.study_call_signals enable row level security;
drop policy if exists study_call_signals_recipient_read on public.study_call_signals;
create policy study_call_signals_recipient_read on public.study_call_signals for select to authenticated using(recipient_id=auth.uid());

create or replace function public.expire_stale_study_calls(p_conversation_id uuid,p_squad_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin update public.study_calls c set status='ended',ended_at=now() where c.status in ('ringing','active') and ((p_conversation_id is not null and c.conversation_id=p_conversation_id) or (p_squad_id is not null and c.squad_id=p_squad_id)) and not exists(select 1 from public.study_call_participants p where p.call_id=c.id and p.left_at is null and p.last_seen_at>now()-interval '90 seconds'); end $$;
create or replace function public.create_study_call(p_conversation_id uuid default null,p_squad_id uuid default null,p_media_kind text default 'video') returns uuid language plpgsql security definer set search_path=public,pg_temp as $$ declare v_user uuid:=auth.uid(); v_id uuid; v_name text; v_count integer; begin if v_user is null or ((p_conversation_id is null)=(p_squad_id is null)) then raise exception 'Choose one chat or study squad for this call.'; end if; if p_media_kind not in ('audio','video') then raise exception 'Unsupported call type.'; end if; if p_conversation_id is not null and not exists(select 1 from public.conversation_members where conversation_id=p_conversation_id and profile_id=v_user) then raise exception 'Join this conversation before calling.'; end if; if p_squad_id is not null and not public.is_study_squad_member(p_squad_id,v_user) then raise exception 'Join this squad before calling.'; end if; perform public.expire_stale_study_calls(p_conversation_id,p_squad_id); if p_conversation_id is not null then select count(*) into v_count from public.conversation_members where conversation_id=p_conversation_id; else select count(*) into v_count from public.study_squad_members where squad_id=p_squad_id; end if; if v_count>6 then raise exception 'Group calls currently support up to 6 members.'; end if; insert into public.study_calls(conversation_id,squad_id,created_by,media_kind,status) values(p_conversation_id,p_squad_id,v_user,p_media_kind,'active') returning id into v_id; insert into public.study_call_participants(call_id,profile_id) values(v_id,v_user); select display_name into v_name from public.profiles where id=v_user; if p_conversation_id is not null then insert into public.study_call_invitations(call_id,profile_id) select v_id,profile_id from public.conversation_members where conversation_id=p_conversation_id and profile_id<>v_user; else insert into public.study_call_invitations(call_id,profile_id) select v_id,profile_id from public.study_squad_members where squad_id=p_squad_id and profile_id<>v_user; end if; insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id) select i.profile_id,v_user,coalesce(v_name,'FUTO Life member'),'call_invite','Incoming ' || p_media_kind || ' call',coalesce(v_name,'A member') || ' started a call.','/calls/' || v_id::text,v_id from public.study_call_invitations i where i.call_id=v_id; return v_id; exception when unique_violation then raise exception 'A call is already active in this chat or squad.'; end $$;

create or replace function public.join_study_call(p_call_id uuid) returns text language plpgsql security definer set search_path=public,pg_temp as $$ declare v_user uuid:=auth.uid(); v_room text; v_status text; begin select room_name,status into v_room,v_status from public.study_calls where id=p_call_id for update; if v_room is null or v_status='ended' then raise exception 'This call has ended.'; end if; if not exists(select 1 from public.study_call_invitations where call_id=p_call_id and profile_id=v_user) and not exists(select 1 from public.study_call_participants where call_id=p_call_id and profile_id=v_user) then raise exception 'You were not invited to this call.'; end if; update public.study_call_invitations set status='accepted' where call_id=p_call_id and profile_id=v_user; insert into public.study_call_participants(call_id,profile_id) values(p_call_id,v_user) on conflict(call_id,profile_id) do update set joined_at=now(),left_at=null; update public.study_calls set status='active' where id=p_call_id; return v_room; end $$;
create or replace function public.join_study_call(p_call_id uuid) returns text language plpgsql security definer set search_path=public,pg_temp as $$ declare v_user uuid:=auth.uid(); v_room text; v_status text; v_count integer; begin select room_name,status into v_room,v_status from public.study_calls where id=p_call_id for update; if v_room is null or v_status='ended' then raise exception 'This call has ended.'; end if; if not exists(select 1 from public.study_call_invitations where call_id=p_call_id and profile_id=v_user) and not exists(select 1 from public.study_call_participants where call_id=p_call_id and profile_id=v_user) then raise exception 'You were not invited to this call.'; end if; update public.study_call_participants set left_at=now() where call_id=p_call_id and left_at is null and last_seen_at<now()-interval '90 seconds'; select count(*) into v_count from public.study_call_participants where call_id=p_call_id and left_at is null; if v_count>=6 and not exists(select 1 from public.study_call_participants where call_id=p_call_id and profile_id=v_user and left_at is null) then raise exception 'This group call is full (6 members).'; end if; update public.study_call_invitations set status='accepted' where call_id=p_call_id and profile_id=v_user; insert into public.study_call_participants(call_id,profile_id) values(p_call_id,v_user) on conflict(call_id,profile_id) do update set joined_at=now(),last_seen_at=now(),left_at=null; update public.study_calls set status='active' where id=p_call_id; return v_room; end $$;

create or replace function public.decline_study_call(p_call_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin update public.study_call_invitations set status='declined' where call_id=p_call_id and profile_id=auth.uid() and status='invited'; if not found then raise exception 'Call invite not found.'; end if; end $$;

create or replace function public.leave_study_call(p_call_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin update public.study_call_participants set left_at=now() where call_id=p_call_id and profile_id=auth.uid() and left_at is null; if not found then raise exception 'You are not in this call.'; end if; if not exists(select 1 from public.study_call_participants where call_id=p_call_id and left_at is null) then update public.study_calls set status='ended',ended_at=now() where id=p_call_id; end if; end $$;
create or replace function public.heartbeat_study_call(p_call_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin update public.study_call_participants set last_seen_at=now() where call_id=p_call_id and profile_id=auth.uid() and left_at is null; if not found then raise exception 'You are no longer in this call.'; end if; end $$;

create or replace function public.end_study_call(p_call_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin if not exists(select 1 from public.study_calls where id=p_call_id and created_by=auth.uid()) then raise exception 'Only the call host can end the call for everyone.'; end if; update public.study_calls set status='ended',ended_at=now() where id=p_call_id; update public.study_call_participants set left_at=coalesce(left_at,now()) where call_id=p_call_id; end $$;

create or replace function public.send_message_notifications() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ declare v_name text; begin select display_name into v_name from public.profiles where id=new.sender_id; insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id) select cm.profile_id,new.sender_id,coalesce(v_name,'FUTO Life member'),'message',coalesce(v_name,'New message'),'You have a new chat message.',case when c.kind='direct' then '/chats/direct/' else '/chats/groups/' end || c.id::text,new.id from public.conversation_members cm join public.conversations c on c.id=cm.conversation_id where cm.conversation_id=new.conversation_id and cm.profile_id<>new.sender_id; return new; end $$;
drop trigger if exists messages_create_notifications on public.messages;
create trigger messages_create_notifications after insert on public.messages for each row when (new.is_deleted=false) execute function public.send_message_notifications();

create or replace function public.send_friendship_notifications() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ declare v_actor uuid; v_recipient uuid; v_name text; v_type text; v_title text; begin if tg_op='INSERT' and new.status='pending' then v_actor:=new.requester_id; v_recipient:=new.addressee_id; v_type:='friend_request'; v_title:='New friend request'; elsif tg_op='UPDATE' and old.status='pending' and new.status='accepted' then v_actor:=new.addressee_id; v_recipient:=new.requester_id; v_type:='friend_accepted'; v_title:='Friend request accepted'; else return new; end if; select display_name into v_name from public.profiles where id=v_actor; insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id) values(v_recipient,v_actor,coalesce(v_name,'FUTO Life member'),v_type,v_title,coalesce(v_name,'A member') || case when v_type='friend_request' then ' sent you a friend request.' else ' accepted your friend request.' end,'/chats/friends',new.id); return new; end $$;
drop trigger if exists friendships_create_notifications on public.friendships;
drop trigger if exists friendships_accept_notifications on public.friendships;
create trigger friendships_create_notifications after insert on public.friendships for each row execute function public.send_friendship_notifications();
create trigger friendships_accept_notifications after update of status on public.friendships for each row execute function public.send_friendship_notifications();
create or replace function public.clear_study_call_signals_when_ended() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ begin if new.status='ended' and old.status<>'ended' then delete from public.study_call_signals where call_id=new.id; end if; return new; end $$;
drop trigger if exists study_calls_clear_signals on public.study_calls;
create trigger study_calls_clear_signals after update of status on public.study_calls for each row execute function public.clear_study_call_signals_when_ended();
create or replace function public.send_conversation_invite_notification() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ declare v_actor uuid; v_name text; v_title text; begin select c.created_by,c.title into v_actor,v_title from public.conversations c where c.id=new.conversation_id and c.kind in ('direct','group'); if v_actor is null or new.profile_id=v_actor then return new; end if; select display_name into v_name from public.profiles where id=v_actor; insert into public.notifications(recipient_id,actor_id,actor_name,notification_type,title,summary,target_path,entity_id) values(new.profile_id,v_actor,coalesce(v_name,'FUTO Life member'),'message',case when v_title is null then 'New direct chat' else 'Group chat invitation' end,case when v_title is null then coalesce(v_name,'A member') || ' started a conversation with you.' else coalesce(v_name,'A member') || ' added you to ' || v_title || '.' end,case when v_title is null then '/chats/direct/' else '/chats/groups/' end || new.conversation_id::text,new.conversation_id); return new; end $$;
drop trigger if exists conversation_members_notify on public.conversation_members;
create trigger conversation_members_notify after insert on public.conversation_members for each row execute function public.send_conversation_invite_notification();

create or replace function public.get_study_call_state(p_call_id uuid) returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$ declare v_user uuid:=auth.uid(); v_result jsonb; begin if v_user is null then raise exception 'Sign in to join a call.'; end if; if not public.is_study_call_participant(p_call_id,v_user) and not exists(select 1 from public.study_call_invitations where call_id=p_call_id and profile_id=v_user) then raise exception 'You were not invited to this call.'; end if; select jsonb_build_object('id',c.id,'room_name',c.room_name,'conversation_id',c.conversation_id,'squad_id',c.squad_id,'media_kind',c.media_kind,'status',c.status,'created_by',c.created_by,'participants',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'avatar_url',p.avatar_url) order by p.display_name) from public.study_call_participants cp join public.profiles p on p.id=cp.profile_id where cp.call_id=c.id and cp.left_at is null and cp.last_seen_at>now()-interval '90 seconds'),'[]'::jsonb)) into v_result from public.study_calls c where c.id=p_call_id; return v_result; end $$;
create or replace function public.send_study_call_signal(p_call_id uuid,p_recipient_id uuid,p_payload jsonb) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin if auth.uid() is null or p_recipient_id=auth.uid() or not public.is_study_call_participant(p_call_id,auth.uid()) or not public.is_study_call_participant(p_call_id,p_recipient_id) then raise exception 'Call signaling is limited to current participants.'; end if; if pg_column_size(p_payload)>20000 then raise exception 'Call signal is too large.'; end if; insert into public.study_call_signals(call_id,sender_id,recipient_id,payload) values(p_call_id,auth.uid(),p_recipient_id,p_payload); end $$;
create or replace function public.get_study_call_signals(p_call_id uuid) returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$ declare v_result jsonb; begin if not public.is_study_call_participant(p_call_id) then raise exception 'You are not in this call.'; end if; select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'sender_id',s.sender_id,'payload',s.payload,'created_at',s.created_at) order by s.created_at),'[]'::jsonb) into v_result from (select id,sender_id,payload,created_at from public.study_call_signals where call_id=p_call_id and recipient_id=auth.uid() and created_at>now()-interval '10 minutes' order by created_at desc limit 100) s; return v_result; end $$;

revoke all on function public.review_study_squad_join_request(uuid,boolean) from public,anon;
revoke all on function public.create_study_call(uuid,uuid,text) from public,anon;
revoke all on function public.join_study_call(uuid) from public,anon;
revoke all on function public.decline_study_call(uuid) from public,anon;
revoke all on function public.leave_study_call(uuid) from public,anon;
revoke all on function public.end_study_call(uuid) from public,anon;
revoke all on function public.heartbeat_study_call(uuid) from public,anon;
revoke all on function public.expire_stale_study_calls(uuid,uuid) from public,anon,authenticated;
revoke all on function public.get_study_call_state(uuid) from public,anon;
revoke all on function public.send_study_call_signal(uuid,uuid,jsonb) from public,anon;
revoke all on function public.get_study_call_signals(uuid) from public,anon;
revoke all on function public.get_study_squad_join_requests() from public,anon;
revoke all on function public.is_study_call_participant(uuid,uuid) from public,anon,authenticated;
revoke all on function public.is_study_call_participant(uuid) from public,anon;
grant execute on function public.is_study_call_participant(uuid) to authenticated;
grant execute on function public.get_study_call_state(uuid) to authenticated;
grant execute on function public.send_study_call_signal(uuid,uuid,jsonb) to authenticated;
grant execute on function public.get_study_call_signals(uuid) to authenticated;
grant execute on function public.review_study_squad_join_request(uuid,boolean) to authenticated;
grant execute on function public.get_study_squad_join_requests() to authenticated;
grant execute on function public.create_study_call(uuid,uuid,text) to authenticated;
grant execute on function public.join_study_call(uuid) to authenticated;
grant execute on function public.decline_study_call(uuid) to authenticated;
grant execute on function public.leave_study_call(uuid) to authenticated;
grant execute on function public.heartbeat_study_call(uuid) to authenticated;
grant execute on function public.end_study_call(uuid) to authenticated;
