import type { AvatarConfig, Beard, EyeColor, HairColor, Sex, Skin } from './avatar';
import { CLOTH_COLORS, ClothColor, clothingSlots, colorKey, DEFAULT_OUTFIT, garmentOf, normalizeOutfit, Outfit, WARDROBE } from './vetements';

/**
 * Avatar 3D : caractéristiques choisies par l'utilisateur et leur traduction en déformations
 * du modèle. Aucune dépendance à l'interface ni au rendu : tout est testable ici.
 *
 * Les curseurs vont de 0 à 1 (0,5 = moyenne), sauf mention contraire.
 */
export type Face = 'ovale' | 'carre' | 'rectangulaire' | 'rond' | 'triangulaire' | 'coeur' | 'diamant';
export type EyeShape = 'amande' | 'rond' | 'allonge' | 'tombant' | 'bride';
export type BrowShape = 'naturel' | 'droit' | 'arque' | 'anguleux';
export type Nose = 'fin' | 'large' | 'droit' | 'arrondi' | 'retrousse';
export type Lips = 'fines' | 'moyennes' | 'epaisses';
export type MouthWidth = 'etroite' | 'normale' | 'large';
export type Ears = 'normales' | 'petites' | 'grandes' | 'rondes' | 'pointues' | 'decollees';
export type FacialHair = 'aucune' | 'naissante' | 'moustache' | 'bouc' | 'courte' | 'pleine' | 'longue';
export type Scar = 'aucune' | 'sourcil' | 'joue' | 'menton';
export type HairStyle =
  | 'rase' | 'court' | 'degrade' | 'crepus' | 'afro' | 'boucle' | 'ondule' | 'raie' | 'nattes' | 'tresses' | 'long' | 'chignon' | 'carre' | 'lisse' | 'queue';

export interface Avatar3D extends Outfit {
  v: 1;
  sex: Sex;
  skinTone: number;
  face: Face;
  hairStyle: HairStyle;
  hairTone: number;
  hairLength: number;
  hairVolume: number;
  eyeColor: Exclude<EyeColor, 'noir'> | 'ambre';
  eyeSize: number;
  eyeShape: EyeShape;
  eyeSpacing: number;
  eyeTilt: number;
  browShape: BrowShape;
  browThickness: number;
  nose: Nose;
  lips: Lips;
  mouthWidth: MouthWidth;
  height: number;
  weight: number;
  shoulders: number;
  hips: number;
  waist: number;
  muscle: number;
  legs: number;
  beard: FacialHair;
  scar: Scar;
  /** Nombre de grains de beauté, de 0 à 5. */
  moles: number;
  freckles: number;
  wrinkles: number;
  ears: Ears;
  bodyHair: number;
}

export interface Option<T> { id: T; label: string }

export const FACES: Record<Sex, Option<Face>[]> = {
  homme: [
    { id: 'ovale', label: 'Ovale' }, { id: 'carre', label: 'Carré' }, { id: 'rectangulaire', label: 'Rectangulaire' },
    { id: 'rond', label: 'Rond' }, { id: 'triangulaire', label: 'Triangulaire' },
  ],
  femme: [
    { id: 'ovale', label: 'Ovale' }, { id: 'rond', label: 'Rond' }, { id: 'coeur', label: 'En cœur' },
    { id: 'carre', label: 'Carré' }, { id: 'diamant', label: 'En diamant' },
  ],
};

export const HAIR_STYLES: Record<Sex, Option<HairStyle>[]> = {
  homme: [
    { id: 'court', label: 'Court' }, { id: 'degrade', label: 'Dégradé' }, { id: 'rase', label: 'Rasé' },
    { id: 'crepus', label: 'Crépus' }, { id: 'afro', label: 'Afro' }, { id: 'boucle', label: 'Bouclés' },
    { id: 'ondule', label: 'Ondulés' }, { id: 'raie', label: 'Raie sur le côté' }, { id: 'nattes', label: 'Nattes collées' },
    { id: 'tresses', label: 'Tresses' }, { id: 'long', label: 'Longs' }, { id: 'chignon', label: 'Chignon' },
  ],
  femme: [
    { id: 'boucle', label: 'Bouclés' }, { id: 'afro', label: 'Afro' }, { id: 'crepus', label: 'Crépus courts' },
    { id: 'tresses', label: 'Tresses' }, { id: 'nattes', label: 'Nattes collées' }, { id: 'chignon', label: 'Chignon' },
    { id: 'ondule', label: 'Ondulés' }, { id: 'long', label: 'Longs' }, { id: 'lisse', label: 'Lisses' },
    { id: 'carre', label: 'Carré' }, { id: 'queue', label: 'Queue-de-cheval' }, { id: 'court', label: 'Courts' }, { id: 'degrade', label: 'Dégradé' },
  ],
};

export const EYE_COLORS_3D: (Option<Avatar3D['eyeColor']> & { color: string })[] = [
  { id: 'marron', label: 'Marron', color: '#5A3018' }, { id: 'noisette', label: 'Noisette', color: '#8A6430' },
  { id: 'vert', label: 'Vert', color: '#5C8450' }, { id: 'bleu', label: 'Bleu', color: '#4A83B8' },
  { id: 'gris', label: 'Gris', color: '#8796A0' }, { id: 'ambre', label: 'Ambre', color: '#BE7A1E' },
];
export const EYE_SHAPES: Option<EyeShape>[] = [
  { id: 'amande', label: 'Amande' }, { id: 'rond', label: 'Ronds' }, { id: 'allonge', label: 'Allongés' },
  { id: 'tombant', label: 'Tombants' }, { id: 'bride', label: 'Bridés' },
];
export const BROW_SHAPES: Option<BrowShape>[] = [
  { id: 'naturel', label: 'Naturels' }, { id: 'droit', label: 'Droits' }, { id: 'arque', label: 'Arqués' }, { id: 'anguleux', label: 'Anguleux' },
];
export const NOSES: Option<Nose>[] = [
  { id: 'droit', label: 'Droit' }, { id: 'fin', label: 'Fin' }, { id: 'large', label: 'Large' }, { id: 'arrondi', label: 'Arrondi' }, { id: 'retrousse', label: 'Retroussé' },
];
export const LIPS: Option<Lips>[] = [
  { id: 'fines', label: 'Fines' }, { id: 'moyennes', label: 'Moyennes' }, { id: 'epaisses', label: 'Épaisses' },
];
export const MOUTH_WIDTHS: Option<MouthWidth>[] = [
  { id: 'etroite', label: 'Étroite' }, { id: 'normale', label: 'Normale' }, { id: 'large', label: 'Large' },
];
export const EARS: Option<Ears>[] = [
  { id: 'normales', label: 'Normales' }, { id: 'petites', label: 'Petites' }, { id: 'grandes', label: 'Grandes' },
  { id: 'rondes', label: 'Rondes' }, { id: 'pointues', label: 'Pointues' }, { id: 'decollees', label: 'Décollées' },
];
export const FACIAL_HAIRS: Option<FacialHair>[] = [
  { id: 'aucune', label: 'Aucune' }, { id: 'naissante', label: 'De 3 jours' }, { id: 'moustache', label: 'Moustache' }, { id: 'bouc', label: 'Bouc' },
  { id: 'courte', label: 'Barbe courte' }, { id: 'pleine', label: 'Barbe pleine' }, { id: 'longue', label: 'Barbe longue' },
];
export const SCARS: Option<Scar>[] = [
  { id: 'aucune', label: 'Aucune' }, { id: 'sourcil', label: 'Sourcil' }, { id: 'joue', label: 'Joue' }, { id: 'menton', label: 'Menton' },
];
/** Couleurs du haut avant la garde-robe, par indice. */
const LEGACY_OUTFIT: ClothColor[] = ['blanc', 'beige', 'vert', 'bleu', 'bordeaux', 'beige', 'bordeaux', 'noir'];

/** Dégradés continus des curseurs : [position, couleur]. */
export type Gradient = [number, string][];
export const SKIN_GRADIENT: Gradient = [
  [0, '#F0D3C0'], [0.12, '#E8C2A6'], [0.25, '#DDB08B'], [0.37, '#CF9B70'], [0.5, '#BD855A'],
  [0.62, '#9C6640'], [0.74, '#7A4B2E'], [0.87, '#573321'], [1, '#331E16'],
];
/** Repères nommés du curseur de cheveux, dans l'ordre du cahier des charges. */
export const HAIR_TONES: { at: number; label: string; color: string }[] = [
  { at: 0, label: 'Noir', color: '#14110F' }, { at: 0.09, label: 'Brun foncé', color: '#2B1B13' }, { at: 0.18, label: 'Brun chocolat', color: '#452A1B' },
  { at: 0.27, label: 'Châtain', color: '#66422A' }, { at: 0.36, label: 'Châtain clair', color: '#8C6240' }, { at: 0.45, label: 'Blond foncé', color: '#A98253' },
  { at: 0.54, label: 'Blond clair', color: '#D0AE78' }, { at: 0.63, label: 'Blond platine', color: '#EBDDBE' }, { at: 0.72, label: 'Roux', color: '#B45321' },
  { at: 0.81, label: 'Auburn', color: '#74301F' }, { at: 0.9, label: 'Gris', color: '#8F8D8B' }, { at: 1, label: 'Blanc', color: '#EFEDEA' },
];
export const HAIR_GRADIENT: Gradient = HAIR_TONES.map((h) => [h.at, h.color]);
const SKIN_NAMES: [number, string][] = [
  [0.07, 'Très clair'], [0.19, 'Clair'], [0.28, 'Beige'], [0.38, 'Doré'], [0.47, 'Métissé clair'], [0.56, 'Métissé foncé'],
  [0.65, 'Brun clair'], [0.76, 'Brun foncé'], [0.88, 'Noir clair'], [1.01, 'Noir profond'],
];

export type RGB = [number, number, number];
export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function rgbToHex(c: RGB): string {
  return `#${c.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0')).join('')}`;
}
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Couleur d'un dégradé à une position précise (interpolation continue). */
export function gradientAt(g: Gradient, t: number): RGB {
  const x = clamp01(t);
  for (let i = 1; i < g.length; i++) {
    if (x <= g[i][0]) {
      const k = (x - g[i - 1][0]) / (g[i][0] - g[i - 1][0]);
      const a = hexToRgb(g[i - 1][1]), b = hexToRgb(g[i][1]);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
  }
  return hexToRgb(g[g.length - 1][1]);
}
export const skinColorOf = (a: Avatar3D): RGB => gradientAt(SKIN_GRADIENT, a.skinTone);
export const hairColorOf = (a: Avatar3D): RGB => gradientAt(HAIR_GRADIENT, a.hairTone);
export const skinToneName = (t: number) => SKIN_NAMES.find(([max]) => t < max)?.[1] ?? 'Noir profond';
export const hairToneName = (t: number) =>
  HAIR_TONES.reduce((best, h) => (Math.abs(h.at - t) < Math.abs(best.at - t) ? h : best)).label;

const COMMON = {
  v: 1 as const, hairTone: 0, hairLength: 0.5, hairVolume: 0.5, eyeColor: 'marron' as const, eyeSize: 0.5, eyeShape: 'amande' as const,
  eyeSpacing: 0.5, eyeTilt: 0.5, browShape: 'naturel' as const, nose: 'droit' as const, lips: 'moyennes' as const, mouthWidth: 'normale' as const,
  height: 0.5, weight: 0.5, shoulders: 0.5, hips: 0.5, waist: 0.5, legs: 0.5, beard: 'aucune' as const, scar: 'aucune' as const,
  moles: 0, freckles: 0, wrinkles: 0, ears: 'normales' as const, bodyHair: 0,
};
export const DEFAULT_3D: Record<Sex, Avatar3D> = {
  homme: { ...COMMON, sex: 'homme', face: 'ovale', skinTone: 0.62, hairStyle: 'degrade', browThickness: 0.6, muscle: 0.55, ...DEFAULT_OUTFIT.homme },
  femme: { ...COMMON, sex: 'femme', face: 'ovale', skinTone: 0.52, hairStyle: 'boucle', browThickness: 0.42, muscle: 0.45, ...DEFAULT_OUTFIT.femme },
};

const inList = <T,>(list: Option<T>[], id: unknown): id is T => list.some((o) => o.id === id);
const pick = <T,>(list: Option<T>[], id: unknown, fallback: T): T => (inList(list, id) ? id : fallback);
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : fallback);

/** Rend toute donnée enregistrée utilisable : valeurs manquantes, inconnues ou hors bornes remplacées. */
export function normalize3D(raw: unknown): Avatar3D | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Partial<Record<keyof Avatar3D, unknown>>;
  if (r.sex !== 'homme' && r.sex !== 'femme') return null;
  const d = DEFAULT_3D[r.sex];
  const n = (k: keyof Avatar3D) => num(r[k], d[k] as number);
  return {
    v: 1, sex: r.sex, skinTone: n('skinTone'), face: pick(FACES[r.sex], r.face, d.face), hairStyle: pick(HAIR_STYLES[r.sex], r.hairStyle, d.hairStyle),
    hairTone: n('hairTone'), hairLength: n('hairLength'), hairVolume: n('hairVolume'), eyeColor: pick(EYE_COLORS_3D, r.eyeColor, d.eyeColor),
    eyeSize: n('eyeSize'), eyeShape: pick(EYE_SHAPES, r.eyeShape, d.eyeShape), eyeSpacing: n('eyeSpacing'), eyeTilt: n('eyeTilt'),
    browShape: pick(BROW_SHAPES, r.browShape, d.browShape), browThickness: n('browThickness'), nose: pick(NOSES, r.nose, d.nose),
    lips: pick(LIPS, r.lips, d.lips), mouthWidth: pick(MOUTH_WIDTHS, r.mouthWidth, d.mouthWidth), height: n('height'), weight: n('weight'),
    shoulders: n('shoulders'), hips: n('hips'), waist: n('waist'), muscle: n('muscle'), legs: n('legs'),
    beard: r.sex === 'homme' ? pick(FACIAL_HAIRS, r.beard, d.beard) : 'aucune', scar: pick(SCARS, r.scar, d.scar),
    moles: typeof r.moles === 'number' && Number.isFinite(r.moles) ? Math.max(0, Math.min(5, Math.round(r.moles))) : 0,
    freckles: n('freckles'), wrinkles: n('wrinkles'), ears: pick(EARS, r.ears, d.ears), bodyHair: n('bodyHair'),
    ...normalizeOutfit(r.sex, typeof r.top === 'string' ? r : { topColor: LEGACY_OUTFIT[Number((raw as { outfit?: unknown }).outfit)] }),
  };
}

/** Change de sexe en gardant tout ce qui reste valable (peau, yeux, morphologie…). */
export function withSex3D(a: Avatar3D, sex: Sex): Avatar3D {
  if (a.sex === sex) return a;
  const d = DEFAULT_3D[sex];
  return {
    ...a, sex, face: pick(FACES[sex], a.face, d.face), hairStyle: d.hairStyle, beard: 'aucune', browThickness: d.browThickness, muscle: d.muscle,
    bodyHair: sex === 'femme' ? 0 : a.bodyHair, ...DEFAULT_OUTFIT[sex],
  };
}

const LEGACY_SKIN: Record<Skin, number> = { claire: 0.15, metisse: 0.47, noire: 0.74 };
const LEGACY_HAIR_TONE: Record<HairColor, number> = { noir: 0, brun: 0.18, chatain: 0.27, blond: 0.5 };
const LEGACY_HAIR: Record<string, HairStyle> = {
  court: 'court', degrade: 'degrade', afro: 'afro', boucle: 'boucle', raie: 'raie', rase: 'rase', crepus: 'crepus', lisse: 'lisse', attache: 'chignon', long: 'long', tresses: 'tresses',
};
const LEGACY_BEARD: Record<Beard, FacialHair> = { aucune: 'aucune', courte: 'courte', bouc: 'bouc', pleine: 'pleine' };

/** Point de départ 3D ressemblant pour un avatar dessiné avec l'ancien éditeur. */
export function from2D(c: AvatarConfig): Avatar3D {
  const d = DEFAULT_3D[c.sex];
  return normalize3D({
    ...d, skinTone: LEGACY_SKIN[c.skin], hairStyle: LEGACY_HAIR[c.hair], hairTone: LEGACY_HAIR_TONE[c.hairColor],
    beard: LEGACY_BEARD[c.beard], eyeColor: c.eyeColor === 'noir' ? 'marron' : c.eyeColor,
  }) ?? d;
}

const nearest = <K extends string>(map: Record<K, number>, t: number): K =>
  (Object.keys(map) as K[]).reduce((b, k) => (Math.abs(map[k] - t) < Math.abs(map[b] - t) ? k : b));

/** Équivalent dessiné : affiché tant que le portrait 3D n'existe pas, et par les anciennes versions de l'appli. */
export function to2D(a: Avatar3D): AvatarConfig {
  const male: Partial<Record<HairStyle, AvatarConfig['hair']>> = { rase: 'rase', court: 'court', degrade: 'degrade', afro: 'afro', crepus: 'court', boucle: 'boucle', ondule: 'boucle', raie: 'raie' };
  const female: Partial<Record<HairStyle, AvatarConfig['hair']>> = {
    boucle: 'boucle', afro: 'crepus', crepus: 'court', tresses: 'tresses', nattes: 'tresses', chignon: 'attache', queue: 'attache', ondule: 'boucle', long: 'long', lisse: 'lisse', carre: 'court', court: 'court', degrade: 'court',
  };
  const beard: Record<FacialHair, Beard> = { aucune: 'aucune', naissante: 'courte', moustache: 'bouc', bouc: 'bouc', courte: 'courte', pleine: 'pleine', longue: 'pleine' };
  return {
    sex: a.sex, skin: nearest(LEGACY_SKIN, a.skinTone), hair: (a.sex === 'homme' ? male[a.hairStyle] : female[a.hairStyle]) ?? 'court',
    hairColor: a.hairTone > 0.68 && a.hairTone < 0.86 ? 'chatain' : nearest(LEGACY_HAIR_TONE, a.hairTone),
    beard: a.sex === 'homme' ? beard[a.beard] : 'aucune', eyeColor: a.eyeColor === 'ambre' ? 'noisette' : a.eyeColor,
  };
}

function randomOutfit(sex: Sex, rnd: () => number): Outfit {
  const one = <T,>(l: T[]) => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))];
  const out = { ...DEFAULT_OUTFIT[sex] };
  for (const slot of [...clothingSlots(sex), 'shoes'] as const) {
    const g = one(WARDROBE[sex][slot]!.items);
    out[slot] = g.id;
    out[colorKey(slot)] = rnd() < 0.6 ? g.color : one(CLOTH_COLORS).id;
  }
  return out;
}

/** Avatar aléatoire plausible. `rnd` est injectable pour les tests. */
export function random3D(sex: Sex, rnd: () => number = Math.random): Avatar3D {
  const one = <T,>(l: Option<T>[]) => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))].id;
  // Valeurs regroupées autour de la moyenne : un visage au hasard reste crédible.
  const mid = (spread: number) => clamp01(0.5 + (rnd() + rnd() - 1) * spread);
  const natural = rnd() < 0.8;
  return {
    v: 1, sex, skinTone: rnd(), face: one(FACES[sex]), hairStyle: one(HAIR_STYLES[sex]), hairTone: natural ? rnd() * 0.5 : rnd(),
    hairLength: mid(0.5), hairVolume: mid(0.5), eyeColor: one(EYE_COLORS_3D), eyeSize: mid(0.4), eyeShape: one(EYE_SHAPES), eyeSpacing: mid(0.4), eyeTilt: mid(0.4),
    browShape: one(BROW_SHAPES), browThickness: mid(0.45), nose: one(NOSES), lips: one(LIPS), mouthWidth: one(MOUTH_WIDTHS),
    height: mid(0.5), weight: mid(0.4), shoulders: mid(0.4), hips: mid(0.4), waist: mid(0.4), muscle: mid(0.4), legs: mid(0.35),
    beard: sex === 'homme' && rnd() < 0.6 ? one(FACIAL_HAIRS) : 'aucune', scar: rnd() < 0.08 ? one(SCARS) : 'aucune',
    moles: rnd() < 0.3 ? 1 + Math.floor(rnd() * 3) : 0, freckles: rnd() < 0.15 ? rnd() : 0, wrinkles: rnd() < 0.2 ? rnd() * 0.8 : 0,
    ears: rnd() < 0.6 ? 'normales' : one(EARS), bodyHair: sex === 'homme' ? rnd() * 0.7 : 0, ...randomOutfit(sex, rnd),
  };
}

export type Weights = Record<string, number>;

/** Traduit l'avatar en poids des déformations du modèle (noms des cibles de `corps.bin`). */
export function morphWeights(a: Avatar3D): Weights {
  const w: Weights = {};
  const add = (name: string, v: number) => { if (Math.abs(v) > 1e-4) w[name] = (w[name] ?? 0) + v; };
  /** Curseur centré : 0 → cible « moins », 1 → cible « plus ». */
  const pair = (minus: string, plus: string, t: number, k = 1) => (t < 0.5 ? add(minus, (0.5 - t) * 2 * k) : add(plus, (t - 0.5) * 2 * k));
  const s = a.sex === 'homme' ? 'male' : 'female';

  // Corpulence × musculature : 9 morphologies de référence, mélangées sans à-coup.
  const axis = (t: number, k: number): [string, number][] => {
    const x = (t - 0.5) * 2 * k;
    return x < 0 ? [['min', -x], ['average', 1 + x]] : [['average', 1 - x], ['max', x]];
  };
  for (const [m, wm] of axis(a.muscle, 1)) for (const [g, wg] of axis(a.weight, 1)) {
    if (m !== 'average' || g !== 'average') add(`${s}:${m}muscle-${g}weight`, wm * wg);
  }
  // Le modèle de base varie peu : on accentue le ventre, les membres et le visage pour que le curseur se voie vraiment.
  pair('membres-gras-decr', 'membres-gras-incr', a.weight, 0.85);
  pair('waist-circ-decr', 'waist-circ-incr', a.weight, 0.85);
  pair('hips-circ-decr', 'hips-circ-incr', a.weight, 0.55);
  pair('bust-circ-decr', 'bust-circ-incr', a.weight, 0.5);
  pair('neck-circ-decr', 'neck-circ-incr', a.weight, 0.45);
  pair('head-fat-decr', 'head-fat-incr', a.weight, 0.7);
  if (a.weight > 0.5) { add('ventre', (a.weight - 0.5) * 0.7); add('double-menton', (a.weight - 0.5) * 1); }
  pair('membres-muscle-decr', 'membres-muscle-incr', a.muscle, 0.8);
  // Environ 20 cm de moins ou de plus que la moyenne.
  if (a.height < 0.5) add(`${s}:minheight`, (0.5 - a.height) * 2 * 0.52); else add(`${s}:maxheight`, (a.height - 0.5) * 2 * 0.28);
  pair('shoulder-dist-decr', 'shoulder-dist-incr', a.shoulders, 0.8);
  pair('vshape-decr', 'vshape-incr', a.shoulders, 0.45);
  pair('hips-circ-decr', 'hips-circ-incr', a.hips, 0.6);
  pair('hip-decr', 'hip-incr', a.hips, 0.5);
  pair('waist-circ-decr', 'waist-circ-incr', a.waist, 0.7);
  pair('legs-decr', 'legs-incr', a.legs, 0.8);

  switch (a.face) {
    case 'ovale': add('head-oval', 0.6); break;
    case 'carre': add('head-square', 0.75); add('chin-width-incr', 0.35); add('chin-bones-incr', 0.4); break;
    case 'rectangulaire': add('head-rectangular', 0.75); add('chin-height-incr', 0.35); break;
    case 'rond': add('head-round', 0.75); add('cheek-volume-incr', 0.5); add('chin-height-decr', 0.3); break;
    case 'triangulaire': add('head-triangular', 0.75); break;
    case 'coeur': add('head-invertedtriangular', 0.7); add('chin-triangle', 0.5); add('cheek-bones-incr', 0.35); break;
    case 'diamant': add('head-diamond', 0.8); add('cheek-bones-incr', 0.6); break;
  }

  pair('eye-scale-decr', 'eye-scale-incr', a.eyeSize, 0.75);
  pair('eye-trans-in', 'eye-trans-out', a.eyeSpacing, 0.7);
  // Inclinaison : coin externe et coin interne en sens contraire.
  pair('eye-corner2-down', 'eye-corner2-up', a.eyeTilt, 0.8);
  pair('eye-corner1-up', 'eye-corner1-down', a.eyeTilt, 0.5);
  switch (a.eyeShape) {
    case 'amande': add('eye-height1-decr', 0.15); break;
    case 'rond': add('eye-height2-incr', 0.8); add('eye-height1-incr', 0.4); add('eye-height3-incr', 0.4); break;
    case 'allonge': add('eye-height2-decr', 0.55); add('eye-height3-decr', 0.3); add('eye-push2-out', 0.6); break;
    case 'tombant': add('eye-corner2-down', 0.7); add('eye-eyefold-angle-down', 0.8); add('eye-height3-decr', 0.35); break;
    case 'bride': add('eye-epicanthus-in', 0.9); add('eye-eyefold-down', 0.7); add('eye-height2-decr', 0.45); add('eye-corner2-up', 0.3); break;
  }

  switch (a.nose) {
    case 'fin': add('nose-width1-decr', 0.6); add('nose-width2-decr', 0.7); add('nose-width3-decr', 0.8); add('nose-point-width-decr', 0.6); add('nose-flaring-decr', 0.6); break;
    case 'large': add('nose-width2-incr', 0.6); add('nose-width3-incr', 0.8); add('nose-point-width-incr', 0.5); add('nose-flaring-incr', 0.6); add('nose-nostrils-width-incr', 0.4); break;
    case 'droit': add('nose-greek-incr', 0.3); add('nose-hump-decr', 0.3); break;
    case 'arrondi': add('nose-point-width-incr', 0.9); add('nose-volume-incr', 0.6); add('nose-width3-incr', 0.35); break;
    case 'retrousse': add('nose-point-up', 0.8); add('nose-base-up', 0.5); add('nose-curve-concave', 0.7); break;
  }

  if (a.lips !== 'moyennes') {
    const k = a.lips === 'fines' ? 'decr' : 'incr', f = a.lips === 'fines' ? 0.7 : 0.65;
    for (const n of ['lowerlip-height', 'upperlip-height', 'lowerlip-volume', 'upperlip-volume']) add(`mouth-${n}-${k}`, f);
  }
  if (a.mouthWidth === 'large') add('mouth-scale-horiz-incr', 0.7);
  if (a.mouthWidth === 'etroite') add('mouth-scale-horiz-decr', 0.7);

  switch (a.ears) {
    case 'petites': add('ear-scale-decr', 0.8); break;
    case 'grandes': add('ear-scale-incr', 0.6); break;
    case 'rondes': add('ear-shape-round', 1); break;
    case 'pointues': add('ear-shape-pointed', 0.8); break;
    case 'decollees': add('ear-wing-incr', 0.9); break;
  }

  if (a.wrinkles > 0) { add(`${s}:old`, a.wrinkles * 0.45); add('eye-bag-incr', a.wrinkles * 0.6); add('mouth-laugh-lines-in', a.wrinkles * 0.5); }
  if (a.sex === 'femme' && (a.shoes === 'talons' || a.shoes === 'aiguilles')) add('talons', 1);
  // Traits de base : mâchoire un peu plus marquée pour les hommes, léger sourire pour tous.
  if (a.sex === 'homme') { add('chin-bones-incr', 0.3); add('chin-width-incr', 0.2); }
  add('mouth-angles-up', 0.35);
  return w;
}

/** Historique « annuler / refaire », borné. */
export interface History<T> { past: T[]; present: T; future: T[] }
export const historyOf = <T,>(present: T): History<T> => ({ past: [], present, future: [] });
export function commit<T>(h: History<T>, next: T, max = 50): History<T> {
  return JSON.stringify(next) === JSON.stringify(h.present) ? h : { past: [...h.past, h.present].slice(-max), present: next, future: [] };
}
export const undo = <T,>(h: History<T>): History<T> =>
  h.past.length === 0 ? h : { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
export const redo = <T,>(h: History<T>): History<T> =>
  h.future.length === 0 ? h : { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };

/** Vrai si l'avatar relu dans le stockage est exactement celui qui vient d'être enregistré. */
export function isSameAvatar(saved: unknown, expected: Avatar3D): boolean {
  const a = normalize3D(saved), b = normalize3D(expected);
  return a != null && b != null && (Object.keys(b) as (keyof Avatar3D)[]).every((k) => a[k] === b[k]);
}

/** Texte du récapitulatif, par étape de l'éditeur. */
export function summaryOf(a: Avatar3D) {
  const label = <T,>(list: Option<T>[], id: T) => list.find((o) => o.id === id)?.label ?? '';
  const low = (s: string) => s.toLowerCase();
  const cloth = (slot: 'top' | 'jacket' | 'bottom' | 'shoes' | 'dress') => {
    const g = garmentOf(a.sex, slot, a[slot]);
    return g?.piece ? `${g.label} (${low(CLOTH_COLORS.find((c) => c.id === a[colorKey(slot)])!.label)})` : null;
  };
  const dress = a.sex === 'femme' ? cloth('dress') : null;
  const marks = [
    a.beard !== 'aucune' ? label(FACIAL_HAIRS, a.beard) : null, a.scar !== 'aucune' ? `Cicatrice : ${low(label(SCARS, a.scar))}` : null,
    a.moles > 0 ? (a.moles === 1 ? '1 grain de beauté' : `${a.moles} grains de beauté`) : null, a.freckles > 0.05 ? 'Taches de rousseur' : null, a.wrinkles > 0.05 ? 'Rides' : null,
  ].filter(Boolean);
  return {
    corps: a.sex === 'homme' ? 'Homme' : 'Femme',
    peau: skinToneName(a.skinTone),
    visage: `${label(FACES[a.sex], a.face)}, nez ${low(label(NOSES, a.nose))}, lèvres ${low(label(LIPS, a.lips))}`,
    yeux: `${label(EYE_COLORS_3D, a.eyeColor)}, sourcils ${low(label(BROW_SHAPES, a.browShape))}`,
    cheveux: `${label(HAIR_STYLES[a.sex], a.hairStyle)}, ${low(hairToneName(a.hairTone))}`,
    details: marks.length ? marks.join(', ') : 'Aucun détail ajouté',
    vetements: dress ?? [cloth('top'), cloth('jacket'), cloth('bottom')].filter(Boolean).join(', '),
    chaussures: cloth('shoes') ?? '',
  };
}
