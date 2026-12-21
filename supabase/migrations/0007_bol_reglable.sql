-- Prière Box : la capacité du bol se règle dans l'application (10 à 100 sujets).
-- Le serveur garde un plafond absolu de 100 sujets dans le bol.

create or replace function public.check_bowl_capacity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'bowl' and (
    select count(*) from public.subjects
    where user_id = new.user_id and status = 'bowl' and id <> new.id
  ) >= 100 then
    raise exception 'Le bol contient déjà 100 sujets';
  end if;
  return new;
end;
$$;
