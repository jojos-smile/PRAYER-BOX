-- Prière Box : profils utilisateurs.
-- Chaque utilisateur ne peut lire et modifier que sa propre ligne (Row Level Security).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 30),
  avatar jsonb not null,
  privacy_accepted_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profil : lecture par son propriétaire" on public.profiles;
create policy "profil : lecture par son propriétaire" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profil : création par son propriétaire" on public.profiles;
create policy "profil : création par son propriétaire" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profil : modification par son propriétaire" on public.profiles;
create policy "profil : modification par son propriétaire" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Aucune politique de suppression ni d'accès anonyme : personne ne lit les profils des autres.

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
