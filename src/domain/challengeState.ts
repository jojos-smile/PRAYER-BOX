import { CHALLENGES, Challenge, drawMonthlyChallenges } from './challenges';

/** expired : défi accepté mais pas terminé avant la fin du mois (classé avec les abandonnés, sans perte ni gain de points). */
export type EntryStatus = 'drawn' | 'in_progress' | 'succeeded' | 'abandoned' | 'refused' | 'expired';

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
  in_progress: ['succeeded', 'abandoned', 'expired'],
  succeeded: [],
  abandoned: [],
  refused: [],
  expired: [],
};

/** Délai minimum entre l'acceptation d'un défi et le bouton « DÉFI TERMINÉ ». */
export const MIN_HOURS_BEFORE_FINISH = 6;

/** Un défi peut être terminé 6 h après son acceptation, et seulement pendant son mois. */
export function finishAvailability(e: ChallengeEntry, now: Date, currentMonth: string): { ok: true } | { ok: false; reason: 'wait'; minutesLeft: number } | { ok: false; reason: 'month_over' } {
  if (e.month !== currentMonth) return { ok: false, reason: 'month_over' };
  const start = new Date(e.decidedAt ?? e.drawnAt).getTime();
  const left = start + MIN_HOURS_BEFORE_FINISH * 3600_000 - now.getTime();
  if (left > 0) return { ok: false, reason: 'wait', minutesLeft: Math.ceil(left / 60_000) };
  return { ok: true };
}

/**
 * Nouveau mois : les défis acceptés et non terminés d'un mois passé deviennent « expirés »
 * (classés avec les abandonnés, sans perte ni gain de points) ; les défis tirés mais jamais
 * acceptés sont simplement refusés.
 */
export function expirePastMonths(entries: ChallengeEntry[], currentMonth: string, now: Date): { entries: ChallengeEntry[]; changed: ChallengeEntry[]; expired: number } {
  const at = now.toISOString();
  const changed: ChallengeEntry[] = [];
  let expired = 0;
  const list = entries.map((e) => {
    if (e.month >= currentMonth) return e;
    if (e.status === 'in_progress') {
      expired++;
      const n: ChallengeEntry = { ...e, status: 'expired', completedAt: at, updatedAt: at };
      changed.push(n);
      return n;
    }
    if (e.status === 'drawn') {
      const n: ChallengeEntry = { ...e, status: 'refused', decidedAt: at, updatedAt: at };
      changed.push(n);
      return n;
    }
    return e;
  });
  return { entries: changed.length ? list : entries, changed, expired };
}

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
