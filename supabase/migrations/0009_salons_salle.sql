-- Prière Box : salons, deuxième version. À exécuter après 0008_salons.sql.
--
-- 1. Places fixes : 7 chaises, chacun garde la sienne.
-- 2. Départ de l'hôte : le salon se ferme 30 secondes plus tard.
-- 3. Langage inapproprié dans le chat : 2 avertissements par session, éjection à la 3e fois,
--    puis des exclusions de plus en plus longues (voir private.sanction_length).
-- 4. Durées de prière de 2, 10 et 15 minutes.

alter table public.prayer_rooms drop constraint if exists prayer_rooms_seconds_check;
alter table public.prayer_rooms add constraint prayer_rooms_seconds_check check (seconds in (0, 120, 180, 300, 360, 600, 900));
alter table public.prayer_rooms add column if not exists closing_at timestamptz;

alter table public.room_members add column if not exists seat smallint check (seat between 0 and 6);
alter table public.room_members add column if not exists warnings smallint not null default 0;
update public.room_members m set seat = x.n from (
  select room_id, user_id, (row_number() over (partition by room_id order by joined_at) - 1)::smallint as n
  from public.room_members where left_at is null
) x where m.room_id = x.room_id and m.user_id = x.user_id and m.seat is null and x.n < 7;

-- Éjections cumulées d'une personne, tous salons confondus. Pour lever une exclusion,
-- efface blocked_until (et mets permanent à false) dans Supabase > Table Editor.
create table if not exists public.room_sanctions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ejections integer not null default 0,
  blocked_until timestamptz,
  permanent boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.room_sanctions enable row level security;
revoke all on public.room_sanctions from anon, authenticated;

-- Ces mots ont aussi un sens innocent (animal, prénom, chaussure) : ils ne doivent pas provoquer d'éjection.
delete from public.moderation_words where word in ('chatte', 'dick', 'tapette', 'bite', 'bites');

-- ---------------------------------------------------------------- Aides internes

-- Durée d'exclusion après la n-ième éjection ; null : à vie.
-- Par séries de 10 : 6 h, 12 h, 24 h, puis 36 h de la 4e à la 9e ; la 10e dépend de la série :
-- 7 jours, 1 mois, 2 mois, 3 mois, 6 mois, 1 an, puis à vie.
create or replace function private.sanction_length(n integer) returns interval
language sql immutable set search_path = '' as $$
  select case
    when n % 10 = 1 then interval '6 hours'
    when n % 10 = 2 then interval '12 hours'
    when n % 10 = 3 then interval '24 hours'
    when n % 10 <> 0 then interval '36 hours'
    else (array[interval '7 days', interval '1 month', interval '2 months', interval '3 months', interval '6 months', interval '1 year'])[n / 10]
  end;
$$;

create or replace function private.has_bad_word(p_text text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from regexp_split_to_table(translate(lower(coalesce(p_text, '')), 'àâäáãéèêëíîïóôöõúùûüçñ', 'aaaaaeeeeiiioooouuuucn'), '[^a-z0-9]+') w
    join public.moderation_words m on m.word = w
  );
$$;

create or replace function private.room_enter(p_room uuid) returns public.prayer_rooms
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  select * into r from public.prayer_rooms where id = p_room for update;
  if r.id is null or not exists (
    select 1 from public.room_members where room_id = p_room and user_id = auth.uid() and left_at is null
  ) then
    raise exception 'Tu ne fais plus partie de ce salon.' using errcode = 'PT410';
  end if;
  if r.closing_at <= now() then raise exception 'Le salon est fermé.' using errcode = 'PT410'; end if;
  return r;
end;
$$;

create or replace function private.check_access() returns void
language plpgsql stable security definer set search_path = '' as $$
declare s public.room_sanctions;
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  if exists (select 1 from public.room_bans where user_id = auth.uid()) then
    raise exception 'L''accès aux salons t''a été retiré à la suite d''un signalement.';
  end if;
  select * into s from public.room_sanctions where user_id = auth.uid();
  if s.permanent then
    raise exception 'Tu es exclu définitivement des salons à cause de propos inappropriés répétés.';
  elsif s.blocked_until > now() then
    raise exception 'Tu as été éjecté pour propos inappropriés. Tu pourras revenir dans les salons à la fin de ton exclusion.';
  end if;
  if not exists (select 1 from public.room_terms where user_id = auth.uid()) then
    raise exception 'Accepte d''abord la charte des salons.';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Ton profil n''est pas encore enregistré en ligne. Vérifie ta connexion puis réessaie.';
  end if;
end;
$$;

-- Fait sortir quelqu'un : ses sujets non priés sont retirés et sa chaise se libère.
create or replace function private.room_remove(p_room uuid, p_user uuid, p_kicked boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  select * into r from public.prayer_rooms where id = p_room for update;
  update public.room_members set left_at = now(), ready = false, seat = null, kicked = kicked or p_kicked
    where room_id = p_room and user_id = p_user and left_at is null;
  if not found then return; end if;

  if private.active_members(p_room) = 0 then
    delete from public.prayer_rooms where id = p_room;
    return;
  end if;

  delete from public.room_subjects where room_id = p_room and user_id = p_user and prayed_at is null;
  if r.current_subject_id is not null and not exists (select 1 from public.room_subjects where id = r.current_subject_id) then
    update public.prayer_rooms set current_subject_id = null, prayer_id = null, spun_at = null, timer_started_at = null where id = p_room;
  elsif r.prayer_id = p_user then
    update public.prayer_rooms set prayer_id = null, spun_at = null, timer_started_at = null where id = p_room;
  end if;
  update public.prayer_rooms set closer_id = null where id = p_room and closer_id = p_user;
  -- L'hôte s'en va : le salon se ferme dans 30 secondes, le temps que chacun sorte.
  if r.host_id = p_user and r.phase <> 'termine' then
    update public.prayer_rooms set host_id = null, closing_at = now() + interval '30 seconds' where id = p_room;
  end if;
  perform private.room_advance(p_room);
  perform private.room_ping(p_room);
end;
$$;

create or replace function private.rooms_cleanup() returns void
language sql security definer set search_path = '' as $$
  delete from public.prayer_rooms where created_at < now() - interval '24 hours' or closing_at < now();
  delete from public.room_join_attempts where at < now() - interval '1 hour';
$$;

-- Éjecte l'utilisateur courant et calcule son exclusion.
create or replace function private.room_eject(p_room uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.room_sanctions;
  v_length interval;
begin
  insert into public.room_sanctions (user_id, ejections) values (auth.uid(), 1)
    on conflict (user_id) do update set ejections = public.room_sanctions.ejections + 1, updated_at = now()
    returning * into s;
  v_length := private.sanction_length(s.ejections);
  update public.room_sanctions set blocked_until = now() + v_length, permanent = v_length is null
    where user_id = auth.uid() returning * into s;
  perform private.room_remove(p_room, auth.uid(), true);
  return jsonb_build_object('ejected', true, 'until', s.blocked_until);
end;
$$;

-- ---------------------------------------------------------------- Fonctions de l'application

create or replace function public.room_home() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'terms', exists (select 1 from public.room_terms where user_id = auth.uid()),
    'room_id', (
      select m.room_id from public.room_members m join public.prayer_rooms r on r.id = m.room_id
      where m.user_id = auth.uid() and m.left_at is null and r.phase <> 'termine'
        and (r.closing_at is null or r.closing_at > now())
        and r.created_at > now() - interval '24 hours'
      order by m.joined_at desc limit 1),
    'sanction', (
      select jsonb_build_object('until', case when s.permanent then null else s.blocked_until end)
      from public.room_sanctions s where s.user_id = auth.uid() and (s.permanent or s.blocked_until > now())),
    'blocked', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.blocked_id, 'name', p.first_name) order by p.first_name)
      from public.user_blocks b join public.profiles p on p.id = b.blocked_id
      where b.blocker_id = auth.uid()), '[]'::jsonb)
  );
$$;

create or replace function public.room_create(p_mode text, p_seconds integer, p_container text, p_color text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 signes, sans I, O, 0 ni 1
  v_code text;
  v_bytes bytea;
  v_id uuid;
begin
  perform private.check_access();
  perform private.leave_all_rooms();
  perform private.rooms_cleanup();
  for attempt in 1..10 loop
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    select string_agg(substr(alphabet, get_byte(v_bytes, i) % 32 + 1, 1), '') into v_code from generate_series(0, 5) i;
    insert into public.prayer_rooms (code, host_id, mode, seconds, container, color)
      values (v_code, auth.uid(), p_mode, p_seconds, p_container, p_color)
      on conflict (code) do nothing returning id into v_id;
    exit when v_id is not null;
  end loop;
  if v_id is null then raise exception 'Le salon n''a pas pu être créé. Réessaie.'; end if;
  insert into public.room_members (room_id, user_id, seat) values (v_id, auth.uid(), 0);
  return v_id;
end;
$$;

create or replace function public.room_join(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.prayer_rooms;
  m public.room_members;
begin
  perform private.check_access();
  if (select count(*) from public.room_join_attempts where user_id = auth.uid() and at > now() - interval '10 minutes') >= 20 then
    return jsonb_build_object('error', 'Trop d''essais. Patiente quelques minutes avant de réessayer.');
  end if;
  insert into public.room_join_attempts (user_id) values (auth.uid());

  select * into r from public.prayer_rooms
    where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'))
      and created_at > now() - interval '24 hours'
    for update;
  if r.id is null or r.phase = 'termine' or r.closing_at is not null then
    return jsonb_build_object('error', 'Aucun salon ouvert ne correspond à ce code.');
  end if;
  select * into m from public.room_members where room_id = r.id and user_id = auth.uid();
  if m.user_id is not null and m.left_at is null then return jsonb_build_object('id', r.id); end if;
  -- Même réponse que pour un code inconnu : la personne n'apprend pas qu'elle est bloquée.
  if coalesce(m.kicked, false) or exists (
    select 1 from public.user_blocks b join public.room_members x on x.room_id = r.id and x.left_at is null
    where (b.blocker_id = x.user_id and b.blocked_id = auth.uid()) or (b.blocker_id = auth.uid() and b.blocked_id = x.user_id and x.user_id = r.host_id)
  ) then
    return jsonb_build_object('error', 'Aucun salon ouvert ne correspond à ce code.');
  end if;
  if private.active_members(r.id) >= 7 then return jsonb_build_object('error', 'Salon plein', 'full', true); end if;
  if r.phase <> 'preparation' then
    return jsonb_build_object('error', 'La prière a déjà commencé dans ce salon.');
  end if;

  perform private.leave_all_rooms();
  insert into public.room_members (room_id, user_id, seat) values (r.id, auth.uid(), (
      select min(n) from generate_series(0, 6) n
      where not exists (select 1 from public.room_members x where x.room_id = r.id and x.left_at is null and x.seat = n)))
    on conflict (room_id, user_id) do update set left_at = null, seat = excluded.seat, ready = false, last_seen = now(), joined_at = clock_timestamp();
  perform private.room_ping(r.id);
  return jsonb_build_object('id', r.id);
end;
$$;

create or replace function public.room_take_host(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
  if r.closing_at is not null then raise exception 'L''hôte a quitté le salon.'; end if;
  if exists (
    select 1 from public.room_members where room_id = p_room and user_id = r.host_id and left_at is null
      and last_seen > now() - interval '2 minutes'
  ) then
    raise exception 'L''hôte est toujours là.';
  end if;
  update public.prayer_rooms set host_id = auth.uid() where id = p_room;
  perform private.room_ping(p_room);
end;
$$;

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
        'id', m.user_id, 'name', p.first_name, 'avatar', p.avatar, 'ready', m.ready, 'seat', m.seat,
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

drop function if exists public.room_send(uuid, text); -- le type de retour change
-- Renvoie {} ou, pour des propos inappropriés, {warning: 1 ou 2} ou {ejected, until}.
-- Rien n'est « levé » dans ce cas : une erreur annulerait l'avertissement.
create function public.room_send(p_room uuid, p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.prayer_rooms;
  t text;
  n integer;
begin
  r := private.room_enter(p_room);
  if r.phase = 'termine' then raise exception 'La session est terminée.'; end if;
  perform private.check_access();
  if private.has_bad_word(p_text) then
    update public.room_members set warnings = warnings + 1 where room_id = p_room and user_id = auth.uid() returning warnings into n;
    if n >= 3 then return private.room_eject(p_room); end if;
    return jsonb_build_object('warning', n);
  end if;
  t := private.clean_text(p_text, 40);
  if (select count(*) from public.room_messages where room_id = p_room and user_id = auth.uid() and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'Doucement : attends quelques secondes avant le prochain message.';
  end if;
  insert into public.room_messages (room_id, user_id, text) values (p_room, auth.uid(), t);
  perform private.room_ping(p_room);
  return '{}'::jsonb;
end;
$$;

-- ---------------------------------------------------------------- Droits

-- Les fonctions ne sont appelables que par un utilisateur connecté ; les aides internes par personne,
-- sauf can_listen, utilisée par la règle du canal temps réel.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' or (n.nspname = 'public' and p.proname like 'room\_%')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' or f.proname = 'can_listen' then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
