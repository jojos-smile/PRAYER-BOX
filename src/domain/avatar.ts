import type { Avatar3D } from './avatar3d';

export type Sex = 'homme' | 'femme';
export type Skin = 'claire' | 'metisse' | 'noire';
export type HairColor = 'noir' | 'brun' | 'chatain' | 'blond';
export type MaleHair = 'court' | 'degrade' | 'afro' | 'boucle' | 'raie' | 'rase';
export type FemaleHair = 'crepus' | 'boucle' | 'lisse' | 'attache' | 'court' | 'long' | 'tresses';
export type Beard = 'aucune' | 'courte' | 'bouc' | 'pleine';
export type EyeColor = 'marron' | 'noisette' | 'noir' | 'bleu' | 'vert' | 'gris';

export interface AvatarConfig {
  sex: Sex;
  skin: Skin;
  hair: MaleHair | FemaleHair;
  hairColor: HairColor;
  beard: Beard;
  /** Facultatif : les avatars créés avant cette option ont les yeux marron. */
  eyeColor?: EyeColor;
  /** Personnage 3D ; absent des avatars créés avant l'éditeur 3D. */
  v3d?: Avatar3D;
  /** Portrait du personnage 3D, en petite image JPEG intégrée. */
  portrait?: string;
}

const MAX_PORTRAIT = 60000;
/** Une image unie se compresse en un motif qui se répète : sa fin n'emploie que quelques caractères. */
const isBlankJpeg = (p: string) => new Set(p.slice(-260, -20)).size < 32;
/**
 * Portrait affichable, ou null. Les avatars des autres membres d'un salon viennent du réseau :
 * seule une petite image intégrée est acceptée, jamais une adresse externe. Un portrait vide est refusé.
 */
export function portraitOf(cfg: AvatarConfig): string | null {
  const p = cfg.portrait;
  return typeof p === 'string' && p.length <= MAX_PORTRAIT && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(p) && !isBlankJpeg(p) ? p : null;
}

export const EYE_COLORS: { id: EyeColor; label: string; color: string }[] = [
  { id: 'marron', label: 'Marron', color: '#5A3A22' },
  { id: 'noisette', label: 'Noisette', color: '#8E6B3A' },
  { id: 'noir', label: 'Noir', color: '#1E1B18' },
  { id: 'bleu', label: 'Bleu', color: '#3E7CB1' },
  { id: 'vert', label: 'Vert', color: '#4E8B57' },
  { id: 'gris', label: 'Gris', color: '#7D8A94' },
];

export function eyeColorOf(cfg: AvatarConfig): string {
  return EYE_COLORS.find((e) => e.id === cfg.eyeColor)?.color ?? EYE_COLORS[0].color;
}

export const SKINS: { id: Skin; label: string; color: string }[] = [
  { id: 'claire', label: 'Claire', color: '#F3D3B5' },
  { id: 'metisse', label: 'Métisse', color: '#C68E5F' },
  { id: 'noire', label: 'Noire', color: '#7A4A2A' },
];

export const HAIR_COLORS: { id: HairColor; label: string; color: string }[] = [
  { id: 'noir', label: 'Noir', color: '#1F1A17' },
  { id: 'brun', label: 'Brun', color: '#4A2E1F' },
  { id: 'chatain', label: 'Châtain', color: '#7B4B2A' },
  { id: 'blond', label: 'Blond', color: '#C9A055' },
];

export const MALE_HAIRS: { id: MaleHair; label: string }[] = [
  { id: 'court', label: 'Court' },
  { id: 'degrade', label: 'Dégradé' },
  { id: 'afro', label: 'Afro' },
  { id: 'boucle', label: 'Bouclé' },
  { id: 'raie', label: 'Raie sur le côté' },
  { id: 'rase', label: 'Rasé' },
];

export const FEMALE_HAIRS: { id: FemaleHair; label: string }[] = [
  { id: 'crepus', label: 'Crépus' },
  { id: 'boucle', label: 'Bouclés' },
  { id: 'lisse', label: 'Lisses' },
  { id: 'attache', label: 'Attachés' },
  { id: 'court', label: 'Courts' },
  { id: 'long', label: 'Longs' },
  { id: 'tresses', label: 'Tresses' },
];

export const BEARDS: { id: Beard; label: string }[] = [
  { id: 'aucune', label: 'Sans barbe' },
  { id: 'courte', label: 'Barbe courte' },
  { id: 'bouc', label: 'Bouc' },
  { id: 'pleine', label: 'Barbe pleine' },
];

export const DEFAULT_AVATAR: AvatarConfig = {
  sex: 'femme',
  skin: 'metisse',
  hair: 'boucle',
  hairColor: 'noir',
  beard: 'aucune',
  eyeColor: 'marron',
};

/** Change le sexe en gardant une coiffure valide et sans barbe pour les femmes. */
export function withSex(cfg: AvatarConfig, sex: Sex): AvatarConfig {
  if (cfg.sex === sex) return cfg;
  return { ...cfg, sex, hair: sex === 'homme' ? 'court' : 'boucle', beard: 'aucune' };
}

export function isValidAvatar(cfg: AvatarConfig): boolean {
  const hairs: string[] = (cfg.sex === 'homme' ? MALE_HAIRS : FEMALE_HAIRS).map((h) => h.id);
  return hairs.includes(cfg.hair) && (cfg.sex === 'homme' || cfg.beard === 'aucune');
}
