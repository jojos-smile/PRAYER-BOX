import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { LoadedAvatar, missingAvatars, RoomMode, RoomState, withAvatars } from '../domain/room';
import { ContainerColor, ContainerId } from '../domain/settings';
import { supabase } from './supabase';

export class RoomError extends Error {
  constructor(message: string, readonly gone = false) {
    super(message);
  }
}

/** Appelle une fonction du serveur ; ses messages d'erreur sont déjà écrits pour l'utilisateur. */
async function call<T = void>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    if (error.code === 'P0001' || error.code === 'PT410') throw new RoomError(error.message, error.code === 'PT410');
    if (error.code === 'PGRST202') throw new RoomError('Les salons ne sont pas encore activés sur le serveur.');
    throw new RoomError('Pas de connexion au salon. Vérifie ton réseau et réessaie.');
  }
  return data as T;
}

export interface RoomHome {
  terms: boolean;
  room_id: string | null;
  /** Exclusion en cours pour propos inappropriés ; until null : à vie. */
  sanction: { until: string | null } | null;
  blocked: { id: string; name: string }[];
}

export type ReportKind = 'message' | 'sujet' | 'personne';

export const rooms = {
  home: () => call<RoomHome>('room_home'),
  acceptTerms: () => call('room_accept_terms'),
  create: (mode: RoomMode, seconds: number, container: ContainerId, color: ContainerColor) =>
    call<string>('room_create', { p_mode: mode, p_seconds: seconds, p_container: container, p_color: color }),
  join: (code: string) => call<{ id?: string; error?: string; full?: boolean }>('room_join', { p_code: code }),
  leave: (room: string) => call('room_leave', { p_room: room }),
  kick: (room: string, user: string) => call('room_kick', { p_room: room, p_user: user }),
  takeHost: (room: string) => call('room_take_host', { p_room: room }),
  configure: (r: Pick<RoomState, 'id' | 'mode' | 'seconds' | 'container' | 'color'>) =>
    call('room_configure', { p_room: r.id, p_mode: r.mode, p_seconds: r.seconds, p_container: r.container, p_color: r.color }),
  saveSubject: (room: string, subject: string | null, text: string) => call('room_save_subject', { p_room: room, p_subject: subject, p_text: text }),
  deleteSubject: (room: string, subject: string) => call('room_delete_subject', { p_room: room, p_subject: subject }),
  ready: (room: string, ready: boolean) => call('room_ready', { p_room: room, p_ready: ready }),
  start: (room: string) => call('room_start', { p_room: room }),
  draw: (room: string) => call('room_draw', { p_room: room }),
  spin: (room: string) => call('room_spin', { p_room: room }),
  finish: (room: string, subject: string) => call('room_finish', { p_room: room, p_subject: subject }),
  conclude: (room: string) => call('room_conclude', { p_room: room }),
  closePrayer: (room: string) => call('room_close_prayer', { p_room: room }),
  end: (room: string) => call('room_end', { p_room: room }),
  send: (room: string, text: string) => call<{ warning?: number; ejected?: boolean; until?: string | null }>('room_send', { p_room: room, p_text: text }),
  report: (room: string, user: string, kind: ReportKind, item: string | null, reason: string) =>
    call('room_report', { p_room: room, p_user: user, p_kind: kind, p_item: item, p_reason: reason }),
  block: (user: string) => call('room_block', { p_user: user }),
  unblock: (user: string) => call('room_unblock', { p_user: user }),
};

/** Sans temps réel, on interroge le serveur souvent ; avec, seulement pour signaler sa présence. */
const POLL_MS = 3000;
const POLL_LIVE_MS = 15000;

/**
 * Suit un salon : un signal temps réel (sans contenu) déclenche la relecture de l'état,
 * et une relecture régulière prend le relais si le temps réel est coupé.
 */
export function useRoom(id: string) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [offset, setOffset] = useState(0);
  const [gone, setGone] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const busy = useRef(false);
  const again = useRef(false);
  const avatars = useRef(new Map<string, LoadedAvatar>());

  const refresh = useCallback(async () => {
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    try {
      do {
        again.current = false;
        const sent = Date.now();
        const s = await call<RoomState>('room_state', { p_room: id });
        setOffset(Date.parse(s.server_now) - (sent + Date.now()) / 2);
        setRoom(withAvatars(s, avatars.current));
        setOffline(false);
        const missing = missingAvatars(s.members, avatars.current);
        if (missing.length) {
          // Sans gravité en cas d'échec : la tête dessinée reste affichée jusqu'à la prochaine lecture.
          const loaded = await call<LoadedAvatar[]>('room_avatars', { p_room: id, p_users: missing }).catch(() => []);
          loaded.forEach((a) => avatars.current.set(a.id, a));
          if (loaded.length) setRoom(withAvatars(s, avatars.current));
        }
      } while (again.current);
    } catch (e) {
      if (e instanceof RoomError && e.gone) setGone(e.message);
      else setOffline(true);
    } finally {
      busy.current = false;
    }
  }, [id]);

  useEffect(() => {
    if (gone) return;
    let live = false;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      if (AppState.currentState !== 'background') await refresh();
      if (!stopped) timer = setTimeout(loop, live ? POLL_LIVE_MS : POLL_MS);
    };
    loop();

    const channel = supabase.channel(`salon:${id}`, { config: { private: true } }).on('broadcast', { event: 'maj' }, () => refresh());
    supabase.realtime
      .setAuth()
      .then(() => {
        if (stopped) return;
        channel.subscribe((status) => {
          live = status === 'SUBSCRIBED';
          if (live) refresh();
        });
      })
      .catch(() => {});
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') refresh();
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
      sub.remove();
      supabase.removeChannel(channel);
    };
  }, [id, gone, refresh]);

  return { room, offset, gone, offline, refresh };
}
