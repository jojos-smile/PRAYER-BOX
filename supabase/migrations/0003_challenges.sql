-- Prière Box : défis mensuels. Chacun ne voit que ses propres défis.

create table if not exists public.challenge_entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  challenge_id integer not null check (challenge_id between 1 and 40),
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  status text not null check (status in ('drawn', 'in_progress', 'succeeded', 'abandoned', 'refused')),
  drawn_at timestamptz not null,
  decided_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null
);

create index if not exists challenge_entries_user_idx on public.challenge_entries (user_id, month);
alter table public.challenge_entries enable row level security;

drop policy if exists "défis : lecture par son propriétaire" on public.challenge_entries;
create policy "défis : lecture par son propriétaire" on public.challenge_entries
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "défis : ajout par son propriétaire" on public.challenge_entries;
create policy "défis : ajout par son propriétaire" on public.challenge_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "défis : modification par son propriétaire" on public.challenge_entries;
create policy "défis : modification par son propriétaire" on public.challenge_entries
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Un seul tirage par mois : jamais plus de 3 défis pour un même mois.
create or replace function public.check_monthly_draw() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.challenge_entries
      where user_id = new.user_id and month = new.month and id <> new.id) >= 3 then
    raise exception 'Tirage du mois déjà effectué';
  end if;
  return new;
end;
$$;

drop trigger if exists challenge_entries_monthly on public.challenge_entries;
create trigger challenge_entries_monthly before insert on public.challenge_entries
  for each row execute function public.check_monthly_draw();
