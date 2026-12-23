import { AvatarConfig } from './avatar';
import { ContainerColor, ContainerId } from './settings';
import { countWords } from './words';

/** Règles des salons de prière (aussi vérifiées par le serveur, voir 0008_salons.sql). */
export const ROOM_MAX_MEMBERS = 7;
export const ROOM_MAX_SUBJECTS_EACH = 7;
export const ROOM_MIN_SUBJECTS = 3;
export const MAX_MESSAGE_WORDS = 40;
export const ROOM_CODE_LENGTH = 6;
/** Durée de l'animation de la fléchette (ou du bol qui s'avance) avant le départ du chrono. */
export const REVEAL_MS = 4000;

export type RoomMode = 'commun' | 'individuel';
export type RoomPhase = 'preparation' | 'priere' | 'conclusion' | 'termine';

export const ROOM_MODES: { id: RoomMode; label: string; hint: string }[] = [
  { id: 'commun', label: 'Un bol commun', hint: 'Tous les sujets vont dans le même bol. Une fléchette désigne la personne qui prie.' },
  { id: 'individuel', label: 'Un bol par personne', hint: 'Chacun remplit son bol, puis touche « Prêt ». Un des bols s’avance et un sujet en sort.' },
];

export const ROOM_DURATIONS: { seconds: number; label: string }[] = [
  { seconds: 120, label: '2 minutes' },
  { seconds: 180, label: '3 minutes' },
  { seconds: 300, label: '5 minutes' },
  { seconds: 360, label: '6 minutes' },
  { seconds: 600, label: '10 minutes' },
  { seconds: 900, label: '15 minutes' },
  { seconds: 0, label: 'Sans limite' },
];

export interface RoomMember {
  id: string;
  name: string;
  /** Sans portrait quand avatar_version est donnée : il se charge à part, une seule fois. */
  avatar: AvatarConfig;
  avatar_version?: string;
  ready: boolean;
  /** Chaise occupée, de 0 à 6. */
  seat: number;
  present: boolean;
  host_away: boolean;
  /** Sujets de cette personne pas encore priés. */
  subjects: number;
}

export interface RoomMessage {
  id: string;
  user_id: string;
  name: string | null;
  text: string;
}

export interface RoomState {
  id: string;
  code: string;
  host_id: string | null;
  mode: RoomMode;
  seconds: number;
  container: ContainerId;
  color: ContainerColor;
  phase: RoomPhase;
  server_now: string;
  drawn_by: string | null;
  drawn_at: string | null;
  prayer_id: string | null;
  spun_at: string | null;
  timer_started_at: string | null;
  closer_id: string | null;
  /** L'hôte est parti : heure de fermeture du salon. */
  closing_at: string | null;
  total: number;
  remaining: number;
  current: { id: string; text: string; author_id: string; author_name: string | null } | null;
  members: RoomMember[];
  mine: { id: string; text: string }[];
  messages: RoomMessage[];
}

/** Code saisi : lettres et chiffres en majuscules, sans espaces ni tirets. */
export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ROOM_CODE_LENGTH);
}

export function isValidMessage(text: string): boolean {
  const n = countWords(text);
  return n >= 1 && n <= MAX_MESSAGE_WORDS && text.length <= 400;
}

/** Ce qui empêche l'hôte de donner le feu vert, ou null si tout est prêt. */
export function startBlocker(room: Pick<RoomState, 'total' | 'mode' | 'members'>): string | null {
  const missing = ROOM_MIN_SUBJECTS - room.total;
  if (missing > 0) return `Encore ${missing} sujet${missing > 1 ? 's' : ''} pour pouvoir commencer.`;
  if (room.mode === 'individuel') {
    const waiting = room.members.filter((m) => m.present && !m.ready).map((m) => m.name);
    if (waiting.length) return `En attente de : ${waiting.join(', ')}.`;
  }
  return null;
}

/** Avertissements avant l'éjection pour propos inappropriés. */
export const MAX_WARNINGS = 2;

/** Angle (en degrés, 0 = en haut, sens horaire) de la chaise n° `index` autour du bol. */
export function seatAngle(index: number, count: number): number {
  return (index * 360) / Math.max(1, count);
}

/** Rotation finale de la fléchette : plusieurs tours complets, puis la place désignée. */
export function arrowTarget(index: number, count: number, turns = 5): number {
  return turns * 360 + seatAngle(index, count);
}

/** Prénoms des personnes parties entre deux états du salon (sans compter soi-même). */
export function departures(before: RoomMember[], after: RoomMember[], me: string): string[] {
  return before.filter((m) => m.id !== me && !after.some((x) => x.id === m.id)).map((m) => m.name);
}

/** Fin d'exclusion en clair ; null : à vie. */
export function sanctionText(until: string | null): string {
  if (!until) return 'Tu es exclu définitivement des salons de prière.';
  const d = new Date(until);
  const day = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `Tu pourras revenir dans les salons le ${day} à ${time}.`;
}

/** Temps écoulé et restant, à l'heure du serveur (`offsetMs` = heure serveur - heure du téléphone). */
export function roomClock(startedAt: string | null, seconds: number, nowMs: number, offsetMs: number) {
  if (!startedAt) return { started: false, elapsed: 0, left: seconds, over: false };
  const elapsed = (nowMs + offsetMs - Date.parse(startedAt)) / 1000;
  if (elapsed < 0) return { started: false, elapsed: 0, left: seconds, over: false };
  return { started: true, elapsed, left: Math.max(0, seconds - elapsed), over: seconds > 0 && elapsed >= seconds };
}

export interface LoadedAvatar {
  id: string;
  version: string;
  avatar: AvatarConfig;
}

export type AvatarCache = ReadonlyMap<string, LoadedAvatar>;

/** Personnes dont le portrait n'est pas encore chargé, ou a changé depuis. */
export function missingAvatars(members: RoomMember[], cache: AvatarCache): string[] {
  return members.filter((m) => m.avatar_version && cache.get(m.id)?.version !== m.avatar_version).map((m) => m.id);
}

/** Remet les portraits déjà chargés ; l'ancien reste affiché pendant que le nouveau arrive. */
export function withAvatars<T extends { members: RoomMember[] }>(room: T, cache: AvatarCache): T {
  return { ...room, members: room.members.map((m) => ({ ...m, avatar: (m.avatar_version && cache.get(m.id)?.avatar) || m.avatar })) };
}
