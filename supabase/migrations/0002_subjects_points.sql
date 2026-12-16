-- Prière Box : sujets de prière et registre des points.
-- Chaque utilisateur ne voit et ne modifie que ses propres lignes (Row Level Security).

create table if not exists public.subjects (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id text not null check (char_length(category_id) between 1 and 200),
  text text not null check (char_length(text) between 1 and 400),
  status text not null check (status in ('library', 'bowl', 'answered', 'trash')),
  previous_status text check (previous_status in ('library', 'bowl', 'answered')),
  draws jsonb not null default '[]'::jsonb,
  prayers jsonb not null default '[]'::jsonb,
  answered_at timestamptz,
  testimony text check (char_length(testimony) <= 1000),
  trashed_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create index if not exists subjects_user_idx on public.subjects (user_id);
alter table public.subjects enable row level security;

drop policy if exists "sujets : tout par son propriétaire" on public.subjects;
create policy "sujets : tout par son propriétaire" on public.subjects
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Jamais plus de 40 sujets dans le bol, même si l'application était contournée.
create or replace function public.check_bowl_capacity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'bowl' and (
    select count(*) from public.subjects
    where user_id = new.user_id and status = 'bowl' and id <> new.id
  ) >= 40 then
    raise exception 'Le bol contient déjà 40 sujets';
  end if;
  return new;
end;
$$;

drop trigger if exists subjects_bowl_capacity on public.subjects;
create trigger subjects_bowl_capacity before insert or update on public.subjects
  for each row execute function public.check_bowl_capacity();

-- Registre des points : une ligne par gain ou perte, identifiée par une clé unique
-- (un même gain ne peut jamais être enregistré deux fois).
create table if not exists public.point_events (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (char_length(key) <= 200),
  kind text not null check (kind in ('daily_open', 'prayer', 'challenge_success', 'challenge_abandon', 'tracker')),
  day date not null,
  amount integer not null check (amount between -5 and 10),
  at timestamptz not null,
  primary key (user_id, key)
);

alter table public.point_events enable row level security;

drop policy if exists "points : lecture par son propriétaire" on public.point_events;
create policy "points : lecture par son propriétaire" on public.point_events
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "points : ajout par son propriétaire" on public.point_events;
create policy "points : ajout par son propriétaire" on public.point_events
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Seules les croix de « Ma journée » peuvent être retirées (décocher une case).
drop policy if exists "points : retrait des croix par son propriétaire" on public.point_events;
create policy "points : retrait des croix par son propriétaire" on public.point_events
  for delete to authenticated using ((select auth.uid()) = user_id and kind = 'tracker');

-- Plafonds quotidiens vérifiés côté serveur : 10 points de prière, 9 points de suivi, montants fixes.
create or replace function public.check_point_rules() returns trigger
language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  if new.kind = 'daily_open' and new.amount <> 1 then raise exception 'Montant invalide'; end if;
  if new.kind = 'prayer' and new.amount <> 1 then raise exception 'Montant invalide'; end if;
  if new.kind = 'tracker' and new.amount <> 1 then raise exception 'Montant invalide'; end if;
  if new.kind = 'challenge_success' and new.amount <> 10 then raise exception 'Montant invalide'; end if;
  if new.kind = 'challenge_abandon' and new.amount not in (0, -2, -5) then raise exception 'Montant invalide'; end if;
  if new.kind in ('prayer', 'tracker') then
    select count(*) into n from public.point_events
      where user_id = new.user_id and day = new.day and kind = new.kind;
    if (new.kind = 'prayer' and n >= 10) or (new.kind = 'tracker' and n >= 9) then
      raise exception 'Plafond quotidien atteint';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists point_events_rules on public.point_events;
create trigger point_events_rules before insert on public.point_events
  for each row execute function public.check_point_rules();
