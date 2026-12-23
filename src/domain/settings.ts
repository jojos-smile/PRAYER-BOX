export type BackgroundId =
  | 'blanc-etoile' | 'ciel-nuit' | 'etoiles-filantes' | 'lever-soleil' | 'ciel-dore' | 'nature' | 'livre' | 'blanc'
  | 'arbre-fruite' | 'vague' | 'coucher-soleil' | 'plage';
export type ContainerId =
  | 'bol' | 'boite' | 'tirelire' | 'coeur' | 'bible' | 'coffre' | 'tirelire-bois' | 'verre' | 'assiette' | 'bouteille';
export type ContainerColor = 'blanc' | 'gris' | 'rose' | 'violet' | 'bleu' | 'vert-clair'
  | 'tiffany' | 'beige' | 'orange' | 'mimosa' | 'amande' | 'marron-clair';
export type MelodyId =
  | '1-piano-doux' | '2-piano-celeste' | '3-harpe' | '4-piano-pluie' | '5-acoustique' | '6-nature-oiseaux' | '7-meditation'
  | '8-orgue-doux' | '9-flute-paisible' | '10-boite-a-musique' | '11-cordes-douces' | '12-louange-guitare-piano';

export const BACKGROUNDS: { id: BackgroundId; label: string }[] = [
  { id: 'blanc-etoile', label: 'Blanc étoilé' },
  { id: 'ciel-nuit', label: 'Ciel étoilé nocturne' },
  { id: 'etoiles-filantes', label: 'Ciel avec étoiles filantes' },
  { id: 'lever-soleil', label: 'Lever du soleil' },
  { id: 'ciel-dore', label: 'Ciel doré' },
  { id: 'nature', label: 'Paysage naturel' },
  { id: 'livre', label: 'Livre biblique ouvert' },
  { id: 'blanc', label: 'Fond blanc minimaliste' },
  { id: 'arbre-fruite', label: 'Arbre fruité' },
  { id: 'vague', label: 'Une vague' },
  { id: 'coucher-soleil', label: 'Coucher du soleil' },
  { id: 'plage', label: 'La plage' },
];

export const CONTAINERS: { id: ContainerId; label: string }[] = [
  { id: 'bol', label: 'Bol blanc' },
  { id: 'boite', label: 'Petite boîte PRIÈRE BOX' },
  { id: 'tirelire', label: 'Petite tirelire' },
  { id: 'coeur', label: 'Boîte en forme de cœur' },
  { id: 'bible', label: 'Livre (Bible)' },
  { id: 'coffre', label: 'Coffre-fort' },
  { id: 'tirelire-bois', label: 'Tirelire en bois' },
  { id: 'verre', label: 'Verre d’eau (vide)' },
  { id: 'assiette', label: 'Assiette' },
  { id: 'bouteille', label: 'Bouteille d’eau' },
];

/** Couleurs proposées pour tous les contenants : [fond, contour]. */
export const CONTAINER_COLORS: { id: ContainerColor; label: string; fill: string; edge: string }[] = [
  { id: 'blanc', label: 'Blanc', fill: '#FFFFFF', edge: '#E8DCC2' },
  { id: 'gris', label: 'Gris', fill: '#D9D9DE', edge: '#A9A9B2' },
  { id: 'rose', label: 'Rose', fill: '#F7D6E0', edge: '#E3A3B8' },
  { id: 'violet', label: 'Violet clair', fill: '#E3D7F5', edge: '#B9A2DE' },
  { id: 'bleu', label: 'Bleu clair', fill: '#D3E6F8', edge: '#97BFE4' },
  { id: 'vert-clair', label: 'Vert clair', fill: '#D8EFD3', edge: '#9FCF95' },
  { id: 'tiffany', label: 'Bleu Tiffany', fill: '#A5E3DE', edge: '#4DB5AC' },
  { id: 'beige', label: 'Beige', fill: '#EFE3CB', edge: '#C9B384' },
  { id: 'orange', label: 'Orange', fill: '#FFC58A', edge: '#E58A33' },
  { id: 'mimosa', label: 'Jaune mimosa', fill: '#FFE78F', edge: '#E3B92B' },
  { id: 'amande', label: 'Vert amande', fill: '#C9DDB0', edge: '#8BAF6A' },
  { id: 'marron-clair', label: 'Marron clair', fill: '#D2AB80', edge: '#9A6F43' },
];

/** Couleurs successives du « + » de l'onglet Invitation : toutes, sauf le blanc. */
export const INVITE_COLORS = CONTAINER_COLORS.filter((c) => c.id !== 'blanc').map((c) => c.edge);

export function containerColor(id: ContainerColor) {
  return CONTAINER_COLORS.find((c) => c.id === id) ?? CONTAINER_COLORS[0];
}

export const MELODIES: { id: MelodyId; label: string }[] = [
  { id: '1-piano-doux', label: 'Piano doux' },
  { id: '2-piano-celeste', label: 'Piano et ambiance céleste' },
  { id: '3-harpe', label: 'Harpe relaxante' },
  { id: '4-piano-pluie', label: 'Piano et pluie légère' },
  { id: '5-acoustique', label: 'Instrumental acoustique doux' },
  { id: '6-nature-oiseaux', label: 'Ambiance nature avec oiseaux' },
  { id: '7-meditation', label: 'Mélodie méditative avec nappes musicales' },
  { id: '8-orgue-doux', label: 'Orgue doux' },
  { id: '9-flute-paisible', label: 'Flûte paisible' },
  { id: '10-boite-a-musique', label: 'Boîte à musique' },
  { id: '11-cordes-douces', label: 'Cordes douces' },
  { id: '12-louange-guitare-piano', label: 'Louange guitare et piano' },
];

/** Volume de départ volontairement bas : jamais de musique trop forte. */
export const DEFAULT_VOLUME = 0.3;
export const MAX_START_VOLUME = 0.5;

/** Durées de prière proposées, en minutes (2 par défaut). */
export const PRAYER_MINUTES = [2, 3, 5, 10, 15] as const;
export const DEFAULT_PRAYER_MINUTES = 2;

export { BOWL_CAPACITIES } from './bowl';
import { BOWL_CAPACITIES as CAPS, BOWL_CAPACITY } from './bowl';

export interface Settings {
  background: BackgroundId;
  container: ContainerId;
  containerColor: ContainerColor;
  melody: MelodyId;
  musicOn: boolean;
  /** Durée du moment de prière, en minutes. */
  prayerMinutes: number;
  /** Nombre maximum de sujets dans le bol (10 à 100, 70 par défaut). */
  bowlCapacity: number;
  volume: number; // 0 à 1
  reminderOn: boolean;
  reminderHour: number; // 0 à 23
  monthlyNotifOn: boolean;
  customCategories: string[];
  tutorialDone: boolean;
  /** Date de la dernière remise à zéro des statistiques (une fois par 24 h). */
  statsResetAt?: string;
  /** Date du dernier « Tout réinitialiser » (une fois par semaine). */
  progressResetAt?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  background: 'blanc-etoile',
  container: 'bol',
  containerColor: 'blanc',
  melody: '1-piano-doux',
  musicOn: false,
  prayerMinutes: DEFAULT_PRAYER_MINUTES,
  bowlCapacity: BOWL_CAPACITY,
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

/** Fusionne des réglages lus (local ou en ligne) en écartant les valeurs inconnues. */
export function mergeSettings(raw: Partial<Settings> | null | undefined): Settings {
  const m = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  if (!BACKGROUNDS.some((b) => b.id === m.background)) m.background = DEFAULT_SETTINGS.background;
  if (!CONTAINERS.some((c) => c.id === m.container)) m.container = DEFAULT_SETTINGS.container;
  // Le vert foncé n'est plus proposé : ceux qui l'avaient choisi gardent un bol vert.
  if ((m.containerColor as string) === 'vert-fonce') m.containerColor = 'vert-clair';
  if (!CONTAINER_COLORS.some((c) => c.id === m.containerColor)) m.containerColor = DEFAULT_SETTINGS.containerColor;
  if (!MELODIES.some((x) => x.id === m.melody)) m.melody = DEFAULT_SETTINGS.melody;
  if (!(PRAYER_MINUTES as readonly number[]).includes(m.prayerMinutes)) m.prayerMinutes = DEFAULT_PRAYER_MINUTES;
  if (!(CAPS as readonly number[]).includes(m.bowlCapacity)) m.bowlCapacity = BOWL_CAPACITY;
  return m;
}
