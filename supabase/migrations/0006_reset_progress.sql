-- Prière Box : « Tout réinitialiser » (points, niveau, défis, Ma journée), une fois par semaine.

alter table public.profiles add column if not exists progress_reset_at timestamptz;

create or replace function public.reset_my_progress() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  last_reset timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  select progress_reset_at into last_reset from public.profiles where id = auth.uid();
  if last_reset is not null and last_reset > now() - interval '7 days' then
    raise exception 'Réinitialisation possible une fois par semaine';
  end if;
  delete from public.point_events where user_id = auth.uid();
  delete from public.challenge_entries where user_id = auth.uid();
  update public.profiles set progress_reset_at = now() where id = auth.uid();
  return now();
end;
$$;

revoke all on function public.reset_my_progress() from public, anon;
grant execute on function public.reset_my_progress() to authenticated;
