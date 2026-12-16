import { CHALLENGES, Challenge, drawMonthlyChallenges } from './challenges';

export type EntryStatus = 'drawn' | 'in_progress' | 'succeeded' | 'abandoned' | 'refused';

/** Un défi tiré pour un mois donné. */
export interface ChallengeEntry {
  id: string;
  challengeId: number;
  month: string; // AAAA-MM du tirage
  status: EntryStatus;
  drawnAt: string;
  decidedAt?: string;
  completedAt?: string;
  updatedAt: string;
}

export type ChallengeResult = { ok: true; entries: ChallengeEntry[]; changed: ChallengeEntry[] } | { ok: false; error: 'already_spun' | 'not_found' | 'bad_status' };

export const challengeById = (id: number): Challenge | undefined => CHALLENGES.find((c) => c.id === id);

/** La roue n'est utilisable qu'une fois par mois civil. */
export function hasSpun(entries: ChallengeEntry[], month: string): boolean {
  return entries.some((e) => e.month === month);
}

/** Tirage du mois : 2 ou 3 défis, hors défis en cours et déjà réussis. */
export function spin(entries: ChallengeEntry[], month: string, now: Date, newId: () => string, random: () => number = Math.random): ChallengeResult {
  if (hasSpun(entries, month)) return { ok: false, error: 'already_spun' };
  const excluded = new Set(entries.filter((e) => e.status === 'in_progress' || e.status === 'succeeded').map((e) => e.challengeId));
  const picked = drawMonthlyChallenges(excluded, random);
  const at = now.toISOString();
  const changed = picked.map<ChallengeEntry>((c) => ({ id: newId(), challengeId: c.id, month, status: 'drawn', drawnAt: at, updatedAt: at }));
  return { ok: true, entries: [...entries, ...changed], changed };
}

const ALLOWED: Record<EntryStatus, EntryStatus[]> = {
  drawn: ['in_progress', 'refused'],
  in_progress: ['succeeded', 'abandoned'],
  succeeded: [],
  abandoned: [],
  refused: [],
};

/**
 * Change le statut d'un défi :
 * tiré → accepté (en cours) ou refusé (sans pénalité, il pourra revenir) ;
 * en cours → réussi (action de l'utilisateur uniquement) ou abandonné.
 */
export function setStatus(entries: ChallengeEntry[], entryId: string, status: EntryStatus, now: Date): ChallengeResult {
  const i = entries.findIndex((e) => e.id === entryId);
  if (i < 0) return { ok: false, error: 'not_found' };
  const e = entries[i];
  if (!ALLOWED[e.status].includes(status)) return { ok: false, error: 'bad_status' };
  const at = now.toISOString();
  const next: ChallengeEntry = {
    ...e,
    status,
    updatedAt: at,
    ...(e.status === 'drawn' ? { decidedAt: at } : {}),
    ...(status === 'succeeded' || status === 'abandoned' ? { completedAt: at } : {}),
  };
  const list = [...entries];
  list[i] = next;
  return { ok: true, entries: list, changed: [next] };
}

/** Nombre de défis de la roue (hors bonus) réussis, pour « DÉFI x/36 ACCOMPLI ». */
export function wheelSuccessCount(entries: ChallengeEntry[]): number {
  return new Set(entries.filter((e) => e.status === 'succeeded' && !challengeById(e.challengeId)?.bonus).map((e) => e.challengeId)).size;
}

/** Angle (degrés) dont tourner la roue pour arrêter la case `challengeId` sous le repère du haut. */
export function wheelTargetAngle(challengeId: number, fullTurns = 6): number {
  const center = (challengeId - 1) * 10 + 5;
  return fullTurns * 360 + ((360 - center) % 360);
}
