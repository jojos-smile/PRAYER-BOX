import type { TextureName } from './rendu';

/** Fichiers embarqués ; voir assets/avatar/LICENCE.md pour leur origine. */
export const AVATAR_FILES: { body: number; hair: number; textures: Record<TextureName, number> } = {
  body: require('../../assets/avatar/corps.bin'),
  hair: require('../../assets/avatar/cheveux.bin'),
  textures: {
    pilosite: require('../../assets/avatar/masque-pilosite.jpg'),
    visage: require('../../assets/avatar/masque-visage.jpg'),
    details: require('../../assets/avatar/masque-details.jpg'),
    teint: require('../../assets/avatar/masque-teint.jpg'),
    bruit: require('../../assets/avatar/bruit.png'),
    racines: require('../../assets/avatar/racines.png'),
  },
};
