/** Clé de jour civil local (AAAA-MM-JJ), selon le fuseau de l'appareil. */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Clé de mois civil local (AAAA-MM). Gère naturellement le passage d'année. */
export function monthKey(d: Date): string {
  return dayKey(d).slice(0, 7);
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}
