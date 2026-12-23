-- Prière Box : dans un salon, le portrait de chacun n'est téléchargé qu'une fois.
-- room_state donne seulement la version de l'avatar ; room_avatars renvoie les portraits demandés.
-- À exécuter après 0009_salons_salle.sql. Peut être relancé sans risque.

create or replace function public.room_state(p_room uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r public.prayer_rooms;
begin
  update public.room_members set last_seen = now()
    where room_id = p_room and user_id = me and left_at is null and last_seen < now() - interval '10 seconds';
  select * into r from public.prayer_rooms where id = p_room;
  if r.closing_at <= now() then
    raise exception 'Le salon est fermé.' using errcode = 'PT410';
  end if;
  if r.id is null or not exists (
    select 1 from public.room_members where room_id = p_room and user_id = me and left_at is null
  ) then
    raise exception 'Tu ne fais plus partie de ce salon.' using errcode = 'PT410';
  end if;

  return jsonb_build_object(
    'id', r.id, 'code', r.code, 'host_id', r.host_id, 'mode', r.mode, 'seconds', r.seconds,
    'container', r.container, 'color', r.color, 'phase', r.phase,
    'server_now', clock_timestamp(), 'closing_at', r.closing_at,
    'drawn_by', r.drawn_by, 'drawn_at', r.drawn_at, 'prayer_id', r.prayer_id,
    'spun_at', r.spun_at, 'timer_started_at', r.timer_started_at, 'closer_id', r.closer_id,
    'total', (select count(*) from public.room_subjects where room_id = r.id),
    'remaining', (select count(*) from public.room_subjects where room_id = r.id and prayed_at is null),
    'current', (
      select jsonb_build_object('id', s.id, 'text', s.text, 'author_id', s.user_id, 'author_name', p.first_name)
      from public.room_subjects s left join public.profiles p on p.id = s.user_id where s.id = r.current_subject_id),
    'members', (
      select jsonb_agg(jsonb_build_object(
        'id', m.user_id, 'name', p.first_name, 'ready', m.ready, 'seat', m.seat,
        -- Sans le portrait, trop lourd pour être renvoyé à chaque lecture : voir room_avatars.
        'avatar', p.avatar - 'portrait' - 'v3d', 'avatar_version', p.updated_at,
        'present', m.last_seen > now() - interval '1 minute',
        'host_away', m.user_id = r.host_id and m.last_seen < now() - interval '2 minutes',
        'subjects', (select count(*) from public.room_subjects s where s.room_id = r.id and s.user_id = m.user_id and s.prayed_at is null)
      ) order by m.seat)
      from public.room_members m join public.profiles p on p.id = m.user_id
      where m.room_id = r.id and m.left_at is null),
    -- Avant le tirage, chacun ne voit que ses propres sujets.
    'mine', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'text', s.text) order by s.created_at)
      from public.room_subjects s where s.room_id = r.id and s.user_id = me), '[]'::jsonb),
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'user_id', x.user_id, 'name', x.first_name, 'text', x.text) order by x.created_at)
      from (
        select g.id, g.user_id, g.text, g.created_at, p.first_name
        from public.room_messages g left join public.profiles p on p.id = g.user_id
        where g.room_id = r.id
          and not exists (select 1 from public.user_blocks b where b.blocker_id = me and b.blocked_id = g.user_id)
        order by g.created_at desc limit 60
      ) x), '[]'::jsonb)
  );
end;
$$;

-- Avatars avec portrait, réservés aux personnes présentes dans le même salon.
create or replace function public.room_avatars(p_room uuid, p_users uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'version', p.updated_at, 'avatar', p.avatar - 'v3d')), '[]'::jsonb)
  from public.room_members m join public.profiles p on p.id = m.user_id
  where m.room_id = p_room and m.left_at is null and m.user_id = any (p_users)
    and exists (select 1 from public.room_members x where x.room_id = p_room and x.user_id = auth.uid() and x.left_at is null);
$$;

revoke all on function public.room_state(uuid), public.room_avatars(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.room_state(uuid), public.room_avatars(uuid, uuid[]) to authenticated;
