-- Prière Box : préférences synchronisées et suppression définitive du compte.

alter table public.profiles add column if not exists settings jsonb not null default '{}'::jsonb;

-- Permet à un utilisateur connecté de supprimer définitivement SON compte.
-- Toutes ses données (profil, sujets, points, défis) sont supprimées en cascade.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
