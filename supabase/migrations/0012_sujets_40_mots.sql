-- Prière Box : dans un salon, un sujet de prière peut faire 40 mots (au lieu de 20).
-- À exécuter après les scripts précédents. Peut être relancé sans risque.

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
  t := private.clean_text(p_text, 40);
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
