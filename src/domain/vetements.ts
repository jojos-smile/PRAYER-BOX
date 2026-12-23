import type { Sex } from './avatar';

/** Garde-robe : modèles, couleurs et règles pour qu'une tenue soit toujours cohérente. */
export type Slot = 'top' | 'jacket' | 'bottom' | 'shoes' | 'dress';
export type ClothColor = 'noir' | 'blanc' | 'beige' | 'bleu' | 'marron' | 'gris' | 'vert' | 'bordeaux';

export interface Outfit {
  top: string;
  topColor: ClothColor;
  /** « aucune » : sans veste. */
  jacket: string;
  jacketColor: ClothColor;
  bottom: string;
  bottomColor: ClothColor;
  shoes: string;
  shoesColor: ClothColor;
  /** « aucune » : haut et bas. Une robe remplace les deux. */
  dress: string;
  dressColor: ClothColor;
}

export const CLOTH_COLORS: { id: ClothColor; label: string; color: string }[] = [
  { id: 'noir', label: 'Noir', color: '#232326' }, { id: 'blanc', label: 'Blanc', color: '#F1EFEA' }, { id: 'beige', label: 'Beige', color: '#D3BE9A' },
  { id: 'bleu', label: 'Bleu', color: '#2F4A7C' }, { id: 'marron', label: 'Marron', color: '#6A4329' }, { id: 'gris', label: 'Gris', color: '#80848B' },
  { id: 'vert', label: 'Vert', color: '#4B6B4C' }, { id: 'bordeaux', label: 'Bordeaux', color: '#7A2433' },
];

export interface Garment {
  id: string;
  label: string;
  /** Pièce de `vetements.bin` ; null pour « sans ». */
  piece: string | null;
  /** Couleur donnée en choisissant le modèle. */
  color: ClothColor;
  /** Détail contrasté (semelle, ceinture, revers) ; la couleur du tissu sinon. */
  trim?: string;
  /** Boutons et lacets. */
  button?: string;
  fabric?: 'coton' | 'laine' | 'jean' | 'soie' | 'cuir';
  floral?: boolean;
  crease?: boolean;
}

const none = (label: string): Garment => ({ id: 'aucune', label, piece: null, color: 'noir' });
const LEATHER = '#3A2618', SOLE = '#CFCBC2', DARK_SOLE = '#1D1916', METAL = '#B9A46A';

export const WARDROBE: Record<Sex, Partial<Record<Slot, { label: string; items: Garment[] }>>> = {
  homme: {
    top: {
      label: 'Chemises', items: [
        { id: 'classique', label: 'Classique', piece: 'h-chemise-classique', color: 'blanc' },
        { id: 'decontractee', label: 'Décontractée', piece: 'h-chemise-decontractee', color: 'bleu', button: '#E9E4DA' },
        { id: 'elegante', label: 'Élégante', piece: 'h-chemise-elegante', color: 'blanc', fabric: 'soie' },
        { id: 'courte', label: 'Manches courtes', piece: 'h-chemise-courte', color: 'beige' },
        { id: 'ouvert', label: 'Col ouvert', piece: 'h-chemise-ouvert', color: 'vert' },
      ],
    },
    jacket: {
      label: 'Vestes', items: [
        none('Sans veste'),
        { id: 'classique', label: 'Costume', piece: 'h-veste-classique', color: 'bleu', fabric: 'laine', button: '#1A1A1C' },
        { id: 'elegante', label: 'Élégante', piece: 'h-veste-elegante', color: 'noir', fabric: 'laine', trim: '#0E0E10', button: '#0E0E10' },
        { id: 'decontractee', label: 'Décontractée', piece: 'h-veste-decontractee', color: 'marron', button: METAL },
        { id: 'moderne', label: 'Moderne', piece: 'h-veste-moderne', color: 'gris', fabric: 'laine', button: '#2A2A2C' },
      ],
    },
    bottom: {
      label: 'Pantalons', items: [
        { id: 'costume', label: 'Costume', piece: 'h-bas-costume', color: 'gris', fabric: 'laine', crease: true, trim: LEATHER, button: METAL },
        { id: 'droit', label: 'Droit', piece: 'h-bas-droit', color: 'bleu', fabric: 'jean' },
        { id: 'decontracte', label: 'Décontracté', piece: 'h-bas-decontracte', color: 'beige' },
        { id: 'elegant', label: 'Élégant', piece: 'h-bas-elegant', color: 'noir', fabric: 'laine', crease: true, trim: '#0B0B0D' },
        { id: 'ample', label: 'Ample', piece: 'h-bas-ample', color: 'gris', button: '#EFEBE2' },
      ],
    },
    shoes: {
      label: 'Chaussures', items: [
        { id: 'noires', label: 'Classiques noires', piece: 'h-chaussures-derby', color: 'noir', fabric: 'cuir', trim: DARK_SOLE, button: '#141314' },
        { id: 'marron', label: 'Classiques marron', piece: 'h-chaussures-derby', color: 'marron', fabric: 'cuir', trim: DARK_SOLE, button: '#2A1A10' },
        { id: 'elegantes', label: 'Élégantes', piece: 'h-chaussures-elegant', color: 'noir', fabric: 'cuir', trim: '#4A2F1C', button: '#141314' },
        { id: 'baskets', label: 'Baskets blanches', piece: 'h-chaussures-baskets', color: 'blanc', fabric: 'cuir', trim: SOLE, button: '#FFFFFF' },
        { id: 'decontractees', label: 'Baskets décontractées', piece: 'h-chaussures-running', color: 'gris', trim: SOLE, button: '#F4F2EC' },
      ],
    },
  },
  femme: {
    dress: {
      label: 'Robes', items: [
        none('Sans robe'),
        { id: 'florale', label: 'Florale élégante', piece: 'f-robe-florale', color: 'bordeaux', floral: true, fabric: 'soie' },
        { id: 'fleurie', label: 'Fleurie', piece: 'f-robe-fleurie', color: 'blanc', floral: true },
        { id: 'unie', label: 'Classique unie', piece: 'f-robe-unie', color: 'bleu', trim: LEATHER, button: METAL },
        { id: 'longue', label: 'Longue élégante', piece: 'f-robe-longue', color: 'vert', fabric: 'soie' },
        { id: 'moderne', label: 'Moderne et sobre', piece: 'f-robe-moderne', color: 'noir' },
      ],
    },
    top: {
      label: 'Hauts', items: [
        { id: 'classique', label: 'Classique', piece: 'f-haut-classique', color: 'beige' },
        { id: 'elegant', label: 'Élégant', piece: 'f-haut-elegant', color: 'bordeaux', fabric: 'soie' },
        { id: 'chemisier', label: 'Chemisier', piece: 'f-haut-chemisier', color: 'blanc', fabric: 'soie' },
        { id: 'long', label: 'Manches longues', piece: 'f-haut-long', color: 'gris' },
        { id: 'decontracte', label: 'Décontracté', piece: 'f-haut-decontracte', color: 'blanc' },
      ],
    },
    bottom: {
      label: 'Bas', items: [
        { id: 'large', label: 'Large élégant', piece: 'f-bas-large', color: 'noir', fabric: 'soie', crease: true },
        { id: 'droit', label: 'Droit', piece: 'f-bas-droit', color: 'bleu', fabric: 'jean' },
        { id: 'fluide', label: 'Fluide', piece: 'f-bas-fluide', color: 'vert', button: '#EFEBE2' },
        { id: 'costume', label: 'Costume', piece: 'f-bas-costume', color: 'gris', fabric: 'laine', crease: true, trim: LEATHER, button: METAL },
        { id: 'jupe', label: 'Jupe longue', piece: 'f-bas-jupe', color: 'bordeaux', fabric: 'soie' },
      ],
    },
    shoes: {
      label: 'Chaussures', items: [
        { id: 'talons', label: 'Talons classiques', piece: 'f-chaussures-talons', color: 'noir', fabric: 'cuir', trim: DARK_SOLE },
        { id: 'aiguilles', label: 'Talons élégants', piece: 'f-chaussures-aiguilles', color: 'bordeaux', fabric: 'cuir', trim: DARK_SOLE },
        { id: 'plates', label: 'Plates', piece: 'f-chaussures-plates', color: 'beige', fabric: 'cuir', trim: '#7A5A3C' },
        { id: 'baskets', label: 'Baskets blanches', piece: 'f-chaussures-baskets', color: 'blanc', fabric: 'cuir', trim: SOLE, button: '#FFFFFF' },
        { id: 'decontractees', label: 'Décontractées', piece: 'f-chaussures-mocassin', color: 'marron', fabric: 'cuir', trim: DARK_SOLE },
      ],
    },
  },
};

/** Rubriques de l'étape « Vêtements », dans l'ordre d'affichage. */
export const clothingSlots = (sex: Sex): Slot[] => (sex === 'homme' ? ['top', 'jacket', 'bottom'] : ['dress', 'top', 'bottom']);
const COLOR_KEY = { top: 'topColor', jacket: 'jacketColor', bottom: 'bottomColor', shoes: 'shoesColor', dress: 'dressColor' } as const;
export const colorKey = <S extends Slot>(slot: S) => COLOR_KEY[slot];

export const DEFAULT_OUTFIT: Record<Sex, Outfit> = {
  homme: { top: 'classique', topColor: 'blanc', jacket: 'aucune', jacketColor: 'bleu', bottom: 'droit', bottomColor: 'bleu', shoes: 'marron', shoesColor: 'marron', dress: 'aucune', dressColor: 'noir' },
  femme: { top: 'chemisier', topColor: 'blanc', jacket: 'aucune', jacketColor: 'noir', bottom: 'jupe', bottomColor: 'bordeaux', shoes: 'plates', shoesColor: 'beige', dress: 'aucune', dressColor: 'bordeaux' },
};

export const garmentOf = (sex: Sex, slot: Slot, id: string): Garment | undefined => WARDROBE[sex][slot]?.items.find((g) => g.id === id);

/** Changement à appliquer quand on touche un modèle : une robe et un ensemble haut-bas s'excluent. */
export function wear(sex: Sex, slot: Slot, id: string): Partial<Outfit> {
  const g = garmentOf(sex, slot, id);
  if (!g) return {};
  const patch: Partial<Outfit> = { [slot]: id };
  if (g.piece) patch[COLOR_KEY[slot]] = g.color;
  if (slot === 'top' || slot === 'bottom') patch.dress = 'aucune';
  return patch;
}

/** Rend une tenue enregistrée utilisable ; toute valeur inconnue reprend la tenue de départ. */
export function normalizeOutfit(sex: Sex, raw: Partial<Record<keyof Outfit, unknown>>): Outfit {
  const d = DEFAULT_OUTFIT[sex], out = { ...d };
  for (const slot of Object.keys(COLOR_KEY) as Slot[]) {
    const id = raw[slot], color = raw[COLOR_KEY[slot]];
    if (typeof id === 'string' && garmentOf(sex, slot, id)) out[slot] = id;
    if (CLOTH_COLORS.some((c) => c.id === color)) out[COLOR_KEY[slot]] = color as ClothColor;
  }
  return out;
}

export interface WornPiece { slot: Slot; piece: string; garment: Garment; color: string }
/** Pièces réellement portées, jamais deux au même endroit. */
export function wornPieces(sex: Sex, o: Outfit): WornPiece[] {
  const dressed = !!garmentOf(sex, 'dress', o.dress)?.piece;
  const slots: Slot[] = dressed ? ['dress', 'shoes'] : ['top', 'jacket', 'bottom', 'shoes'];
  return slots.flatMap((slot) => {
    const garment = garmentOf(sex, slot, o[slot]);
    return garment?.piece ? [{ slot, piece: garment.piece, garment, color: CLOTH_COLORS.find((c) => c.id === o[COLOR_KEY[slot]])!.color }] : [];
  });
}
