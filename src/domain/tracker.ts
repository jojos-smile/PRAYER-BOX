import { startOfDay } from './dates';

export const TRACKER_ACTIONS = [
  { id: 'bible', label: 'Lire / Méditer sa Bible' },
  { id: 'prayer', label: 'Prière' },
  { id: 'tongues', label: 'Prière en langue' },
  { id: 'proclamation', label: 'Proclamation' },
  { id: 'worship', label: 'Adoration / Louange' },
  { id: 'evangelism', label: 'Évangélisation' },
  { id: 'fellowship', label: 'Communion fraternelle' },
  { id: 'fasting', label: 'Jeûne' },
  { id: 'baptism', label: 'Baptême' },
] as const;

export type TrackerActionId = (typeof TRACKER_ACTIONS)[number]['id'];

/** Fenêtre de remplissage rétroactif (validée par JYV : 48 heures). */
export const RETRO_WINDOW_HOURS = 48;

export type CheckRefusal = 'future' | 'too_old';

/**
 * Peut-on cocher ou décocher une case pour le jour `day` ?
 * - jamais un jour futur ;
 * - un jour passé seulement si son début date de moins de 48 heures
 *   (en pratique : aujourd'hui et hier).
 */
export function canEditDay(day: Date, now: Date): { ok: true } | { ok: false; reason: CheckRefusal } {
  const d = startOfDay(day).getTime();
  const today = startOfDay(now).getTime();
  if (d > today) return { ok: false, reason: 'future' };
  if (now.getTime() - d > RETRO_WINDOW_HOURS * 3600 * 1000) return { ok: false, reason: 'too_old' };
  return { ok: true };
}

/** Les deux tableaux du mois : du 1er au 15, puis du 16 au dernier jour. */
export function monthHalves(daysInMonth: number): [number[], number[]] {
  const all = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  return [all.slice(0, 15), all.slice(15)];
}
