export type BackgroundId = 'blanc-etoile' | 'ciel-nuit' | 'etoiles-filantes' | 'lever-soleil' | 'ciel-dore' | 'nature' | 'livre' | 'blanc';
export type ContainerId = 'bol' | 'boite' | 'tirelire';
export type MelodyId = '1-piano-doux' | '2-piano-celeste' | '3-harpe' | '4-piano-pluie' | '5-acoustique' | '6-nature-oiseaux' | '7-meditation';

export const BACKGROUNDS: { id: BackgroundId; label: string }[] = [
  { id: 'blanc-etoile', label: 'Blanc étoilé' },
  { id: 'ciel-nuit', label: 'Ciel étoilé nocturne' },
  { id: 'etoiles-filantes', label: 'Ciel avec étoiles filantes' },
  { id: 'lever-soleil', label: 'Lever du soleil' },
  { id: 'ciel-dore', label: 'Ciel doré' },
  { id: 'nature', label: 'Paysage naturel' },
  { id: 'livre', label: 'Livre biblique ouvert' },
  { id: 'blanc', label: 'Fond blanc minimaliste' },
];

export const CONTAINERS: { id: ContainerId; label: string }[] = [
  { id: 'bol', label: 'Bol blanc' },
  { id: 'boite', label: 'Petite boîte PRAYER BOX' },
  { id: 'tirelire', label: 'Petite tirelire blanche' },
];

export const MELODIES: { id: MelodyId; label: string }[] = [
  { id: '1-piano-doux', label: 'Piano doux' },
  { id: '2-piano-celeste', label: 'Piano et ambiance céleste' },
  { id: '3-harpe', label: 'Harpe relaxante' },
  { id: '4-piano-pluie', label: 'Piano et pluie légère' },
  { id: '5-acoustique', label: 'Instrumental acoustique doux' },
  { id: '6-nature-oiseaux', label: 'Ambiance nature avec oiseaux' },
  { id: '7-meditation', label: 'Mélodie méditative avec nappes musicales' },
];

/** Volume de départ volontairement bas : jamais de musique trop forte. */
export const DEFAULT_VOLUME = 0.3;
export const MAX_START_VOLUME = 0.5;

export interface Settings {
  background: BackgroundId;
  container: ContainerId;
  melody: MelodyId;
  musicOn: boolean;
  volume: number; // 0 à 1
  reminderOn: boolean;
  reminderHour: number; // 0 à 23
  monthlyNotifOn: boolean;
  customCategories: string[];
  tutorialDone: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  background: 'blanc-etoile',
  container: 'bol',
  melody: '1-piano-doux',
  musicOn: false,
  volume: DEFAULT_VOLUME,
  reminderOn: false,
  reminderHour: 20,
  monthlyNotifOn: true,
  customCategories: [],
  tutorialDone: false,
};

export function clampVolume(v: number): number {
  return Math.round(Math.max(0, Math.min(1, v)) * 10) / 10;
}

/** Volume utilisé au démarrage d'une musique : plafonné pour ne jamais surprendre. */
export function startVolume(v: number): number {
  return Math.min(clampVolume(v), MAX_START_VOLUME);
}

/** Ajoute une catégorie personnelle (sans doublon, 40 caractères maximum). */
export function addCustomCategory(list: string[], name: string): string[] {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 40);
  if (!clean || list.some((c) => c.toLowerCase() === clean.toLowerCase())) return list;
  return [...list, clean];
}

export function mergeSettings(raw: Partial<Settings> | null | undefined): Settings {
  return { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
}
