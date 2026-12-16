-- Prière Box : bol jusqu'à 70 sujets, 9 points de prière par jour, défis « non accomplis » en fin de mois.

create or replace function public.check_bowl_capacity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'bowl' and (
    select count(*) from public.subjects
    where user_id = new.user_id and status = 'bowl' and id <> new.id
  ) >= 70 then
    raise exception 'Le bol contient déjà 70 sujets';
  end if;
  return new;
end;
$$;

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
    if (new.kind = 'prayer' and n >= 9) or (new.kind = 'tracker' and n >= 9) then
      raise exception 'Plafond quotidien atteint';
    end if;
  end if;
  return new;
end;
$$;

alter table public.challenge_entries drop constraint if exists challenge_entries_status_check;
alter table public.challenge_entries add constraint challenge_entries_status_check
  check (status in ('drawn', 'in_progress', 'succeeded', 'abandoned', 'refused', 'expired'));
