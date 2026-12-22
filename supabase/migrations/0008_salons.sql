-- Prière Box : salons de prière (onglet Invitation), 7 personnes au maximum.
--
-- Aucune table n'est lisible directement : tout passe par les fonctions room_* ci-dessous,
-- qui vérifient l'identité, la place dans le salon et les règles (hôte, limites, étapes).
-- Le contenu d'un salon (sujets et messages) est effacé quand la session se termine,
-- et au plus tard lors du nettoyage des salons de plus de 24 heures.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- Tables

create table if not exists public.prayer_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  host_id uuid references auth.users (id) on delete set null,
  mode text not null check (mode in ('commun', 'individuel')),
  seconds integer not null check (seconds in (0, 180, 300, 360)), -- 0 : pas de limite de temps
  container text not null default 'bol' check (char_length(container) <= 30),
  color text not null default 'blanc' check (char_length(color) <= 30),
  phase text not null default 'preparation' check (phase in ('preparation', 'priere', 'conclusion', 'termine')),
  current_subject_id uuid,
  drawn_by uuid references auth.users (id) on delete set null,
  drawn_at timestamptz,
  prayer_id uuid references auth.users (id) on delete set null, -- qui prie pour le sujet tiré
  spun_at timestamptz,
  timer_started_at timestamptz,
  closer_id uuid references auth.users (id) on delete set null, -- qui prie pour conclure
  created_at timestamptz not null default now()
);

create table if not exists public.room_members (
  room_id uuid not null references public.prayer_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default clock_timestamp(),
  last_seen timestamptz not null default now(),
  ready boolean not null default false,
  prayers integer not null default 0,
  left_at timestamptz,
  kicked boolean not null default false,
  primary key (room_id, user_id)
);
create index if not exists room_members_user_idx on public.room_members (user_id) where left_at is null;

create table if not exists public.room_subjects (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.prayer_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 400),
  prayed_at timestamptz,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists room_subjects_room_idx on public.room_subjects (room_id);

create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.prayer_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 400),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists room_messages_room_idx on public.room_messages (room_id, created_at);

-- Acceptation de la charte des salons (exigée par Google Play avant toute publication).
create table if not exists public.room_terms (
  user_id uuid primary key references auth.users (id) on delete cascade,
  accepted_at timestamptz not null default now()
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- Signalements, à consulter dans Supabase > Table Editor. Le texte signalé est copié ici,
-- car le contenu du salon est effacé à la fin.
create table if not exists public.room_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  reporter_id uuid references auth.users (id) on delete set null,
  reported_id uuid references auth.users (id) on delete set null,
  reported_name text,
  kind text not null check (kind in ('message', 'sujet', 'personne')),
  content text,
  reason text not null check (char_length(reason) between 1 and 300),
  handled boolean not null default false
);

-- Personnes exclues de tous les salons : l'éditeur ajoute une ligne après un signalement fondé.
create table if not exists public.room_bans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- Mots refusés dans les sujets et les messages (sans accents, en minuscules). Liste modifiable.
create table if not exists public.moderation_words (word text primary key check (word = lower(word)));
insert into public.moderation_words (word) values
  ('connard'), ('connards'), ('connasse'), ('connasses'), ('salope'), ('salopes'), ('salaud'), ('salauds'),
  ('encule'), ('encules'), ('enculer'), ('pute'), ('putes'), ('putain'), ('batard'), ('batards'),
  ('ntm'), ('fdp'), ('nique'), ('niquer'), ('pede'), ('pedes'), ('tapette'), ('gouine'), ('negre'), ('negres'),
  ('bougnoule'), ('bougnoules'), ('youpin'), ('youpins'), ('merde'), ('bite'), ('bites'), ('chatte'),
  ('fuck'), ('fucking'), ('bitch'), ('nigger'), ('nigga'), ('faggot'), ('cunt'), ('asshole'), ('dick'), ('whore'), ('slut')
on conflict do nothing;

-- Essais de code, pour empêcher de deviner un code au hasard.
create table if not exists public.room_join_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default clock_timestamp()
);
create index if not exists room_join_attempts_idx on public.room_join_attempts (user_id, at);

do $$
declare t text;
begin
  foreach t in array array['prayer_rooms', 'room_members', 'room_subjects', 'room_messages', 'room_terms',
                           'user_blocks', 'room_reports', 'room_bans', 'moderation_words', 'room_join_attempts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- Aides internes

-- Prévient les téléphones du salon qu'il y a du nouveau. Le signal ne contient aucune donnée.
create or replace function private.room_ping(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb, 'maj', 'salon:' || p_room::text, true);
exception when others then
  null; -- les téléphones interrogent aussi le serveur régulièrement
end;
$$;

-- Verrouille le salon et vérifie que l'utilisateur en fait partie.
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
  return r;
end;
$$;

create or replace function private.room_enter_host(p_room uuid) returns public.prayer_rooms
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
  if r.host_id is distinct from auth.uid() then raise exception 'Seul l''hôte peut faire cela.'; end if;
  return r;
end;
$$;

create or replace function private.word_count(p_text text) returns integer
language sql immutable set search_path = '' as $$
  select case when btrim(p_text, E' \t\n\r') = '' then 0
    else array_length(regexp_split_to_array(btrim(p_text, E' \t\n\r'), '\s+'), 1) end;
$$;

-- Nettoie et contrôle un texte : longueur, liens (donc fichiers externes), mots refusés.
create or replace function private.clean_text(p_text text, p_max_words integer) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  t text := btrim(coalesce(p_text, ''), E' \t\n\r');
  n integer := private.word_count(t);
  plain text;
begin
  if n = 0 then raise exception 'Écris quelque chose d''abord.'; end if;
  if n > p_max_words then raise exception '% mots maximum.', p_max_words; end if;
  if char_length(t) > 400 then raise exception 'Ce texte est trop long.'; end if;
  if t ~* '(https?:|www\.|[a-z0-9-]+\.(com|fr|net|org|io|ly|gl|tv|link|xyz)(/|\s|$))' then
    raise exception 'Les liens et les fichiers ne peuvent pas être partagés dans un salon.';
  end if;
  plain := translate(lower(t), 'àâäáãéèêëíîïóôöõúùûüçñ', 'aaaaaeeeeiiioooouuuucn');
  if exists (
    select 1 from regexp_split_to_table(plain, '[^a-z0-9]+') w join public.moderation_words m on m.word = w
  ) then
    raise exception 'Ce texte contient un mot qui n''a pas sa place dans un salon de prière.';
  end if;
  return t;
end;
$$;

create or replace function private.active_members(p_room uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.room_members where room_id = p_room and left_at is null;
$$;

create or replace function private.check_access() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  if exists (select 1 from public.room_bans where user_id = auth.uid()) then
    raise exception 'L''accès aux salons t''a été retiré à la suite d''un signalement.';
  end if;
  if not exists (select 1 from public.room_terms where user_id = auth.uid()) then
    raise exception 'Accepte d''abord la charte des salons.';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Ton profil n''est pas encore enregistré en ligne. Vérifie ta connexion puis réessaie.';
  end if;
end;
$$;

-- Plus de sujet à prier : le salon passe à la conclusion.
create or replace function private.room_advance(p_room uuid) returns void
language sql security definer set search_path = '' as $$
  update public.prayer_rooms r set phase = 'conclusion'
  where r.id = p_room and r.phase = 'priere' and r.current_subject_id is null
    and not exists (select 1 from public.room_subjects s where s.room_id = r.id and s.prayed_at is null);
$$;

-- Fait sortir quelqu'un : ses sujets non priés sont retirés, l'hôte est remplacé si besoin.
create or replace function private.room_remove(p_room uuid, p_user uuid, p_kicked boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  select * into r from public.prayer_rooms where id = p_room for update;
  update public.room_members set left_at = now(), ready = false, kicked = kicked or p_kicked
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
  if r.host_id is null or r.host_id = p_user then
    update public.prayer_rooms set host_id = (
      select user_id from public.room_members where room_id = p_room and left_at is null
      order by (last_seen > now() - interval '1 minute') desc, joined_at limit 1
    ) where id = p_room;
  end if;
  perform private.room_advance(p_room);
  perform private.room_ping(p_room);
end;
$$;

create or replace function private.leave_all_rooms() returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  for v in select room_id from public.room_members where user_id = auth.uid() and left_at is null loop
    perform private.room_remove(v, auth.uid(), false);
  end loop;
end;
$$;

create or replace function private.rooms_cleanup() returns void
language sql security definer set search_path = '' as $$
  delete from public.prayer_rooms where created_at < now() - interval '24 hours';
  delete from public.room_join_attempts where at < now() - interval '1 hour';
$$;

-- Canal temps réel : réservé aux personnes présentes dans le salon.
create or replace function private.can_listen(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.room_members
    where user_id = auth.uid() and left_at is null and 'salon:' || room_id::text = p_topic
  );
$$;

drop policy if exists "salons : écoute par les membres" on realtime.messages;
create policy "salons : écoute par les membres" on realtime.messages
  for select to authenticated
  using (realtime.messages.extension = 'broadcast' and private.can_listen((select realtime.topic())));

-- Suppression d'un compte (0004) : quitte d'abord proprement les salons.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  perform private.leave_all_rooms();
  delete from auth.users where id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------- Entrer et sortir

create or replace function public.room_accept_terms() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  insert into public.room_terms (user_id) values (auth.uid()) on conflict do nothing;
end;
$$;

-- Situation de l'utilisateur : charte acceptée ? salon en cours ? personnes bloquées ?
create or replace function public.room_home() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'terms', exists (select 1 from public.room_terms where user_id = auth.uid()),
    'room_id', (
      select m.room_id from public.room_members m join public.prayer_rooms r on r.id = m.room_id
      where m.user_id = auth.uid() and m.left_at is null and r.phase <> 'termine'
        and r.created_at > now() - interval '24 hours'
      order by m.joined_at desc limit 1),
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
  insert into public.room_members (room_id, user_id) values (v_id, auth.uid());
  return v_id;
end;
$$;

-- Renvoie {id} ou {error} : une erreur « levée » annulerait l'enregistrement de l'essai.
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
  if r.id is null or r.phase = 'termine' then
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
  insert into public.room_members (room_id, user_id) values (r.id, auth.uid())
    on conflict (room_id, user_id) do update set left_at = null, ready = false, last_seen = now(), joined_at = clock_timestamp();
  perform private.room_ping(r.id);
  return jsonb_build_object('id', r.id);
end;
$$;

create or replace function public.room_leave(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.room_remove(p_room, auth.uid(), false);
end;
$$;

create or replace function public.room_kick(p_room uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.room_enter_host(p_room);
  if p_user = auth.uid() then raise exception 'Utilise « Quitter le salon ».'; end if;
  perform private.room_remove(p_room, p_user, true);
end;
$$;

-- Si l'hôte ne répond plus depuis 2 minutes, un autre membre peut prendre le relais.
create or replace function public.room_take_host(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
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

-- ---------------------------------------------------------------- État du salon

create or replace function public.room_state(p_room uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r public.prayer_rooms;
begin
  update public.room_members set last_seen = now()
    where room_id = p_room and user_id = me and left_at is null and last_seen < now() - interval '10 seconds';
  select * into r from public.prayer_rooms where id = p_room;
  if r.id is null or not exists (
    select 1 from public.room_members where room_id = p_room and user_id = me and left_at is null
  ) then
    raise exception 'Tu ne fais plus partie de ce salon.' using errcode = 'PT410';
  end if;

  return jsonb_build_object(
    'id', r.id, 'code', r.code, 'host_id', r.host_id, 'mode', r.mode, 'seconds', r.seconds,
    'container', r.container, 'color', r.color, 'phase', r.phase,
    'server_now', clock_timestamp(),
    'drawn_by', r.drawn_by, 'drawn_at', r.drawn_at, 'prayer_id', r.prayer_id,
    'spun_at', r.spun_at, 'timer_started_at', r.timer_started_at, 'closer_id', r.closer_id,
    'total', (select count(*) from public.room_subjects where room_id = r.id),
    'remaining', (select count(*) from public.room_subjects where room_id = r.id and prayed_at is null),
    'current', (
      select jsonb_build_object('id', s.id, 'text', s.text, 'author_id', s.user_id, 'author_name', p.first_name)
      from public.room_subjects s left join public.profiles p on p.id = s.user_id where s.id = r.current_subject_id),
    'members', (
      select jsonb_agg(jsonb_build_object(
        'id', m.user_id, 'name', p.first_name, 'avatar', p.avatar, 'ready', m.ready,
        'present', m.last_seen > now() - interval '1 minute',
        'host_away', m.user_id = r.host_id and m.last_seen < now() - interval '2 minutes',
        'subjects', (select count(*) from public.room_subjects s where s.room_id = r.id and s.user_id = m.user_id and s.prayed_at is null)
      ) order by m.joined_at)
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

-- ---------------------------------------------------------------- Préparation

create or replace function public.room_configure(p_room uuid, p_mode text, p_seconds integer, p_container text, p_color text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter_host(p_room);
  if r.phase <> 'preparation' then raise exception 'La prière a commencé : les réglages sont verrouillés.'; end if;
  if p_mode <> r.mode then update public.room_members set ready = false where room_id = p_room; end if;
  update public.prayer_rooms set mode = p_mode, seconds = p_seconds, container = p_container, color = p_color where id = p_room;
  perform private.room_ping(p_room);
end;
$$;

-- Ajoute un sujet (p_subject vide) ou modifie le sien. 7 sujets par personne au maximum.
create or replace function public.room_save_subject(p_room uuid, p_subject uuid, p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.prayer_rooms;
  t text;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'preparation' then raise exception 'L''hôte a donné le feu vert : les sujets ne sont plus modifiables.'; end if;
  if (select ready from public.room_members where room_id = p_room and user_id = auth.uid()) then
    raise exception 'Tu es prêt : touche « Prêt » à nouveau pour modifier tes sujets.';
  end if;
  t := private.clean_text(p_text, 20);
  if p_subject is null then
    if (select count(*) from public.room_subjects where room_id = p_room and user_id = auth.uid()) >= 7 then
      raise exception 'Tu as déjà déposé 7 sujets, le maximum par personne.';
    end if;
    insert into public.room_subjects (room_id, user_id, text) values (p_room, auth.uid(), t);
  else
    update public.room_subjects set text = t where id = p_subject and room_id = p_room and user_id = auth.uid();
    if not found then raise exception 'Ce sujet n''existe plus.'; end if;
  end if;
  perform private.room_ping(p_room);
end;
$$;

create or replace function public.room_delete_subject(p_room uuid, p_subject uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'preparation' then raise exception 'L''hôte a donné le feu vert : les sujets ne sont plus modifiables.'; end if;
  if (select ready from public.room_members where room_id = p_room and user_id = auth.uid()) then
    raise exception 'Tu es prêt : touche « Prêt » à nouveau pour modifier tes sujets.';
  end if;
  delete from public.room_subjects where id = p_subject and room_id = p_room and user_id = auth.uid();
  perform private.room_ping(p_room);
end;
$$;

create or replace function public.room_ready(p_room uuid, p_ready boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'preparation' then return; end if;
  update public.room_members set ready = p_ready where room_id = p_room and user_id = auth.uid();
  perform private.room_ping(p_room);
end;
$$;

-- Feu vert de l'hôte : au moins 3 sujets ; en mode « un bol par personne », tout le monde doit être prêt.
create or replace function public.room_start(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter_host(p_room);
  if r.phase <> 'preparation' then return; end if;
  if (select count(*) from public.room_subjects where room_id = p_room) < 3 then
    raise exception 'Il faut au moins 3 sujets de prière pour commencer.';
  end if;
  if r.mode = 'individuel' and exists (
    select 1 from public.room_members where room_id = p_room and left_at is null and not ready
      and last_seen > now() - interval '1 minute'
  ) then
    raise exception 'Tout le monde n''est pas encore prêt.';
  end if;
  update public.prayer_rooms set phase = 'priere' where id = p_room;
  perform private.room_ping(p_room);
end;
$$;

-- ---------------------------------------------------------------- Prière

-- Tire un sujet. Bol commun : n'importe quel membre. Un bol par personne : l'hôte ;
-- un bol est choisi au hasard, puis un sujet dedans, et le temps démarre après l'animation.
create or replace function public.room_draw(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.prayer_rooms;
  s public.room_subjects;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'priere' or r.current_subject_id is not null then return; end if; -- quelqu'un a été plus rapide
  if r.mode = 'individuel' then
    if r.host_id is distinct from auth.uid() then raise exception 'Seul l''hôte peut lancer la prière.'; end if;
    select x.* into s from public.room_subjects x
      where x.room_id = p_room and x.prayed_at is null and x.user_id = (
        select m.user_id from public.room_members m
        where m.room_id = p_room and m.left_at is null
          and exists (select 1 from public.room_subjects y where y.room_id = p_room and y.user_id = m.user_id and y.prayed_at is null)
        order by m.prayers, random() limit 1)
      order by random() limit 1;
  else
    select x.* into s from public.room_subjects x where x.room_id = p_room and x.prayed_at is null order by random() limit 1;
  end if;
  if s.id is null then
    perform private.room_advance(p_room);
  else
    update public.prayer_rooms set current_subject_id = s.id, drawn_by = auth.uid(), drawn_at = now(),
      prayer_id = case when mode = 'individuel' then s.user_id end,
      spun_at = null,
      timer_started_at = case when mode = 'individuel' then now() + interval '4 seconds' end
      where id = p_room;
  end if;
  perform private.room_ping(p_room);
end;
$$;

-- La fléchette : désigne au hasard une personne présente, en commençant par celles qui ont le moins prié.
-- L'hôte peut la relancer si la personne désignée ne peut pas prier.
create or replace function public.room_spin(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.prayer_rooms;
  v uuid;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'priere' or r.mode <> 'commun' or r.current_subject_id is null then return; end if;
  if r.prayer_id is not null and r.host_id is distinct from auth.uid() then return; end if;
  select user_id into v from public.room_members
    where room_id = p_room and left_at is null
    order by (user_id is not distinct from r.prayer_id), (last_seen > now() - interval '1 minute') desc, prayers, random() limit 1;
  update public.prayer_rooms set prayer_id = v, spun_at = now(), timer_started_at = now() + interval '4 seconds' where id = p_room;
  perform private.room_ping(p_room);
end;
$$;

-- Fin de la prière : la personne qui prie, l'hôte, ou n'importe quel téléphone une fois le temps écoulé.
create or replace function public.room_finish(p_room uuid, p_subject uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'priere' or r.current_subject_id is distinct from p_subject then return; end if; -- déjà terminé
  if auth.uid() is distinct from r.prayer_id and auth.uid() is distinct from r.host_id
    and not (r.seconds > 0 and r.timer_started_at is not null and now() >= r.timer_started_at + make_interval(secs => r.seconds)) then
    raise exception 'La prière est en cours.';
  end if;
  update public.room_subjects set prayed_at = now() where id = p_subject;
  update public.room_members set prayers = prayers + 1 where room_id = p_room and user_id = r.prayer_id;
  update public.prayer_rooms set current_subject_id = null, drawn_by = null, prayer_id = null, spun_at = null, timer_started_at = null where id = p_room;
  perform private.room_advance(p_room);
  perform private.room_ping(p_room);
end;
$$;

-- ---------------------------------------------------------------- Conclusion

-- L'hôte peut passer à la conclusion avant d'avoir prié pour tous les sujets.
create or replace function public.room_conclude(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter_host(p_room);
  if r.phase <> 'priere' then return; end if;
  update public.prayer_rooms set phase = 'conclusion', current_subject_id = null, prayer_id = null, spun_at = null, timer_started_at = null where id = p_room;
  perform private.room_ping(p_room);
end;
$$;

-- « Je prie pour conclure » : la première personne qui touche le bouton.
create or replace function public.room_close_prayer(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'conclusion' or r.closer_id is not null then return; end if;
  update public.prayer_rooms set closer_id = auth.uid() where id = p_room;
  perform private.room_ping(p_room);
end;
$$;

-- Fin de la session : les sujets et les messages sont effacés du serveur.
create or replace function public.room_end(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.prayer_rooms;
begin
  r := private.room_enter(p_room);
  if r.phase <> 'conclusion' then return; end if;
  if auth.uid() is distinct from r.host_id and auth.uid() is distinct from r.closer_id then
    raise exception 'L''hôte ou la personne qui conclut termine la session.';
  end if;
  update public.prayer_rooms set phase = 'termine' where id = p_room;
  delete from public.room_subjects where room_id = p_room;
  delete from public.room_messages where room_id = p_room;
  perform private.room_ping(p_room);
end;
$$;

-- ---------------------------------------------------------------- Chat et modération

create or replace function public.room_send(p_room uuid, p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.prayer_rooms;
  t text;
begin
  r := private.room_enter(p_room);
  if r.phase = 'termine' then raise exception 'La session est terminée.'; end if;
  perform private.check_access();
  t := private.clean_text(p_text, 40);
  if (select count(*) from public.room_messages where room_id = p_room and user_id = auth.uid() and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'Doucement : attends quelques secondes avant le prochain message.';
  end if;
  insert into public.room_messages (room_id, user_id, text) values (p_room, auth.uid(), t);
  perform private.room_ping(p_room);
end;
$$;

-- Signale un message, le sujet affiché ou une personne du salon. Le texte est relu côté serveur.
create or replace function public.room_report(p_room uuid, p_user uuid, p_kind text, p_item uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.prayer_rooms;
  v_content text;
begin
  r := private.room_enter(p_room);
  if not exists (select 1 from public.room_members where room_id = p_room and user_id = p_user) then
    raise exception 'Cette personne n''est pas dans le salon.';
  end if;
  if (select count(*) from public.room_reports where reporter_id = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Tes signalements ont bien été reçus. Réessaie plus tard.';
  end if;
  if p_kind = 'message' then
    select text into v_content from public.room_messages where id = p_item and room_id = p_room and user_id = p_user;
  elsif p_kind = 'sujet' then
    select text into v_content from public.room_subjects where id = p_item and id = r.current_subject_id and user_id = p_user;
  end if;
  insert into public.room_reports (reporter_id, reported_id, reported_name, kind, content, reason)
    values (auth.uid(), p_user, (select first_name from public.profiles where id = p_user), p_kind, v_content, p_reason);
end;
$$;

create or replace function public.room_block(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connecte-toi pour continuer.'; end if;
  if p_user = auth.uid() then raise exception 'Tu ne peux pas te bloquer toi-même.'; end if;
  -- Seulement une personne croisée dans un salon.
  if not exists (
    select 1 from public.room_members a join public.room_members b on a.room_id = b.room_id
    where a.user_id = auth.uid() and b.user_id = p_user
  ) then
    raise exception 'Cette personne n''est pas dans ton salon.';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (auth.uid(), p_user) on conflict do nothing;
end;
$$;

create or replace function public.room_unblock(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = p_user;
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
