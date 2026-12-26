-- A host can return to the call room after their participant heartbeat expires.
create or replace function public.get_study_call_state(p_call_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_result jsonb;
begin
  if v_user is null then raise exception 'Sign in to join a call.'; end if;
  if not public.is_study_call_participant(p_call_id,v_user)
    and not exists(select 1 from public.study_call_invitations where call_id=p_call_id and profile_id=v_user)
    and not exists(select 1 from public.study_calls where id=p_call_id and created_by=v_user)
  then raise exception 'You were not invited to this call.'; end if;
  select jsonb_build_object(
    'id',c.id,'room_name',c.room_name,'conversation_id',c.conversation_id,'squad_id',c.squad_id,
    'media_kind',c.media_kind,'status',c.status,'created_by',c.created_by,
    'participants',coalesce((
      select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'avatar_url',p.avatar_url) order by p.display_name)
      from public.study_call_participants cp join public.profiles p on p.id=cp.profile_id
      where cp.call_id=c.id and cp.left_at is null and cp.last_seen_at>now()-interval '90 seconds'
    ),'[]'::jsonb)
  ) into v_result from public.study_calls c where c.id=p_call_id;
  return v_result;
end $$;
