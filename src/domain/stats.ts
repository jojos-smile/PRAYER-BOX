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

/** Statistiques calculées à partir des sujets et du registre de points (partie 6.5). */
export function computeStats(subjects: Subject[], ledger: Ledger, today: string, toDayKey: (iso: string) => string): Stats {
  const prayers = subjects.flatMap((s) => s.prayers);
  return {
    prayersTotal: prayers.length,
    prayersToday: prayers.filter((p) => toDayKey(p.at) === today).length,
    subjectsDeposited: subjects.length,
    subjectsAnswered: subjects.filter((s) => s.status === 'answered').length,
    challengesSucceeded: ledger.events.filter((e) => e.kind === 'challenge_success').length,
    challengesAbandoned: ledger.events.filter((e) => e.kind === 'challenge_abandon').length,
    points: total(ledger),
    daysOfUse: new Set(ledger.events.filter((e) => e.kind === 'daily_open').map((e) => e.day)).size,
  };
}

/** Flammes du jour : une par prière récompensée, 10 au maximum. */
export function flamesToday(ledger: Ledger, today: string): number {
  return sumFor(ledger, 'prayer', today);
}
