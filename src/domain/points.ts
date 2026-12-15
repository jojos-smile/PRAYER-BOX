export const DAILY_OPEN_POINTS = 1;
export const PRAYER_POINT = 1;
export const MAX_PRAYER_POINTS_PER_DAY = 10;
export const CHALLENGE_SUCCESS_POINTS = 10;
/** Pénalité selon le rang de l'abandon dans le mois : 1er 0, 2e -5, 3e et suivants -2. */
export function abandonPenalty(rankInMonth: number): number {
  if (rankInMonth <= 1) return 0;
  if (rankInMonth === 2) return -5;
  return -2;
}
export const TRACKER_POINT = 1;
export const MAX_TRACKER_POINTS_PER_DAY = 9;

export type PointKind = 'daily_open' | 'prayer' | 'challenge_success' | 'challenge_abandon' | 'tracker';

/**
 * Chaque gain ou perte est un événement avec une clé unique.
 * Rejouer la même action (fermer puis rouvrir l'application) ne peut donc
 * jamais créditer deux fois la même récompense.
 */
export interface PointEvent {
  key: string;
  kind: PointKind;
  day: string; // AAAA-MM-JJ
  amount: number;
  at: string; // ISO
}

export interface Ledger {
  events: PointEvent[];
}

export function total(ledger: Ledger): number {
  return ledger.events.reduce((sum, e) => sum + e.amount, 0);
}

/** Plus haut total jamais atteint (sert au niveau, qui ne redescend jamais). */
export function bestTotal(ledger: Ledger): number {
  let running = 0;
  let best = 0;
  for (const e of ledger.events) {
    running += e.amount;
    if (running > best) best = running;
  }
  return best;
}

function add(ledger: Ledger, event: PointEvent): Ledger {
  if (ledger.events.some((e) => e.key === event.key)) return ledger;
  return { events: [...ledger.events, event] };
}

export function sumFor(ledger: Ledger, kind: PointKind, day: string): number {
  return ledger.events.filter((e) => e.kind === kind && e.day === day).reduce((s, e) => s + e.amount, 0);
}

/** 1 point à la première ouverture d'une nouvelle journée civile. */
export function recordDailyOpen(ledger: Ledger, day: string, now: Date): Ledger {
  return add(ledger, { key: `open:${day}`, kind: 'daily_open', day, amount: DAILY_OPEN_POINTS, at: now.toISOString() });
}

/**
 * 1 point par prière terminée après un tirage, 10 maximum par jour.
 * `prayerId` identifie la session de prière (une prière ne compte qu'une fois).
 * Renvoie aussi le nombre de prières récompensées du jour.
 */
export function recordPrayer(ledger: Ledger, day: string, prayerId: string, now: Date): { ledger: Ledger; awarded: boolean } {
  if (sumFor(ledger, 'prayer', day) >= MAX_PRAYER_POINTS_PER_DAY) return { ledger, awarded: false };
  const next = add(ledger, { key: `prayer:${prayerId}`, kind: 'prayer', day, amount: PRAYER_POINT, at: now.toISOString() });
  return { ledger: next, awarded: next !== ledger };
}

/** +10 points pour un défi réussi (une seule fois par défi et par mois). */
export function recordChallengeSuccess(ledger: Ledger, challengeId: number, month: string, day: string, now: Date): Ledger {
  return add(ledger, {
    key: `challenge_success:${month}:${challengeId}`,
    kind: 'challenge_success',
    day,
    amount: CHALLENGE_SUCCESS_POINTS,
    at: now.toISOString(),
  });
}

/** 1er abandon du mois : 0 point ; 2e : -5 points ; 3e et suivants : -2 points. */
export function recordChallengeAbandon(ledger: Ledger, challengeId: number, month: string, day: string, now: Date): Ledger {
  const key = `challenge_abandon:${month}:${challengeId}`;
  if (ledger.events.some((e) => e.key === key)) return ledger;
  const previous = ledger.events.filter((e) => e.kind === 'challenge_abandon' && e.key.startsWith(`challenge_abandon:${month}:`)).length;
  return add(ledger, {
    key,
    kind: 'challenge_abandon',
    day,
    amount: abandonPenalty(previous + 1),
    at: now.toISOString(),
  });
}

/** +1 point par croix jaune dans Ma journée (9 actions, donc 9 points maximum par jour). */
export function recordTrackerCheck(ledger: Ledger, day: string, actionId: string, checked: boolean, now: Date): Ledger {
  const key = `tracker:${day}:${actionId}`;
  if (!checked) return { events: ledger.events.filter((e) => e.key !== key) };
  if (sumFor(ledger, 'tracker', day) >= MAX_TRACKER_POINTS_PER_DAY) return ledger;
  return add(ledger, { key, kind: 'tracker', day, amount: TRACKER_POINT, at: now.toISOString() });
}
