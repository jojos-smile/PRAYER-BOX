-- Prière Box : donne à l'application le droit d'utiliser les tables (corrige l'erreur 42501).
-- Les projets Supabase récents n'accordent plus ces droits automatiquement.
-- Les règles RLS restent en place : chacun ne voit et ne modifie que ses propres lignes.
-- Ce script peut être exécuté plusieurs fois sans risque.

grant usage on schema public to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.subjects to authenticated;
grant select, insert, delete on public.point_events to authenticated;
grant select, insert, update on public.challenge_entries to authenticated;

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.point_events enable row level security;
alter table public.challenge_entries enable row level security;
