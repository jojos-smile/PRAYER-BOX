import { Subject } from './bowl';
import { Ledger, sumFor, total } from './points';

export interface Stats {
  prayersTotal: number;
  prayersToday: number;
  subjectsDeposited: number;
  subjectsAnswered: number;
  challengesSucceeded: number;
  challengesAbandoned: number;
  points: number;
  daysOfUse: number;
}

/**
 * Statistiques calculées à partir des sujets et du registre de points (partie 6.5).
 * `since` (date ISO) : statistiques remises à zéro à cette date ; seuls les éléments
 * postérieurs comptent. Les points et le niveau, eux, ne sont jamais effacés.
 */
export function computeStats(subjects: Subject[], ledger: Ledger, today: string, toDayKey: (iso: string) => string, since?: string): Stats {
  const after = (iso: string | undefined) => !since || (iso ?? '') >= since;
  const prayers = subjects.flatMap((s) => s.prayers).filter((p) => after(p.at));
  const events = ledger.events.filter((e) => after(e.at));
  return {
    prayersTotal: prayers.length,
    prayersToday: prayers.filter((p) => toDayKey(p.at) === today).length,
    subjectsDeposited: subjects.filter((s) => after(s.createdAt)).length,
    subjectsAnswered: subjects.filter((s) => s.status === 'answered' && after(s.answeredAt)).length,
    challengesSucceeded: events.filter((e) => e.kind === 'challenge_success').length,
    challengesAbandoned: events.filter((e) => e.kind === 'challenge_abandon').length,
    points: since ? total({ events }) : total(ledger),
    daysOfUse: new Set(events.filter((e) => e.kind === 'daily_open').map((e) => e.day)).size,
  };
}

export const STATS_RESET_COOLDOWN_HOURS = 24;

/** L'effacement des statistiques est possible une fois toutes les 24 h. */
export function canResetStats(lastReset: string | undefined, now: Date): { ok: true } | { ok: false; hoursLeft: number } {
  if (!lastReset) return { ok: true };
  const left = new Date(lastReset).getTime() + STATS_RESET_COOLDOWN_HOURS * 3600_000 - now.getTime();
  return left > 0 ? { ok: false, hoursLeft: Math.ceil(left / 3600_000) } : { ok: true };
}

/** Flammes du jour : une par prière récompensée, 9 au maximum. */
export function flamesToday(ledger: Ledger, today: string): number {
  return sumFor(ledger, 'prayer', today);
}

export const FULL_RESET_COOLDOWN_DAYS = 7;

/** « Tout réinitialiser » est possible une fois par semaine au maximum. */
export function canResetAll(lastReset: string | undefined, now: Date): { ok: true } | { ok: false; daysLeft: number } {
  if (!lastReset) return { ok: true };
  const left = new Date(lastReset).getTime() + FULL_RESET_COOLDOWN_DAYS * 86400_000 - now.getTime();
  return left > 0 ? { ok: false, daysLeft: Math.ceil(left / 86400_000) } : { ok: true };
}
