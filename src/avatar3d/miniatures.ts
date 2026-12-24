import type { ImageSourcePropType } from 'react-native';
import type { Sex } from '../domain/avatar';

/** Planches de vignettes (voir `scripts/avatar3d/miniatures.mjs`), une vignette carrée par option, dans l'ordre des listes. */
const SHEETS: Record<string, ImageSourcePropType> = {
  'femme-bottom': require('../../assets/avatar/miniatures/femme-bottom.jpg'),
  'femme-browShape': require('../../assets/avatar/miniatures/femme-browShape.jpg'),
  'femme-dress': require('../../assets/avatar/miniatures/femme-dress.jpg'),
  'femme-ears': require('../../assets/avatar/miniatures/femme-ears.jpg'),
  'femme-eyeShape': require('../../assets/avatar/miniatures/femme-eyeShape.jpg'),
  'femme-face': require('../../assets/avatar/miniatures/femme-face.jpg'),
  'femme-hairStyle': require('../../assets/avatar/miniatures/femme-hairStyle.jpg'),
  'femme-lips': require('../../assets/avatar/miniatures/femme-lips.jpg'),
  'femme-mouthWidth': require('../../assets/avatar/miniatures/femme-mouthWidth.jpg'),
  'femme-nose': require('../../assets/avatar/miniatures/femme-nose.jpg'),
  'femme-scar': require('../../assets/avatar/miniatures/femme-scar.jpg'),
  'femme-shoes': require('../../assets/avatar/miniatures/femme-shoes.jpg'),
  'femme-top': require('../../assets/avatar/miniatures/femme-top.jpg'),
  'homme-beard': require('../../assets/avatar/miniatures/homme-beard.jpg'),
  'homme-bottom': require('../../assets/avatar/miniatures/homme-bottom.jpg'),
  'homme-browShape': require('../../assets/avatar/miniatures/homme-browShape.jpg'),
  'homme-ears': require('../../assets/avatar/miniatures/homme-ears.jpg'),
  'homme-eyeShape': require('../../assets/avatar/miniatures/homme-eyeShape.jpg'),
  'homme-face': require('../../assets/avatar/miniatures/homme-face.jpg'),
  'homme-hairStyle': require('../../assets/avatar/miniatures/homme-hairStyle.jpg'),
  'homme-jacket': require('../../assets/avatar/miniatures/homme-jacket.jpg'),
  'homme-lips': require('../../assets/avatar/miniatures/homme-lips.jpg'),
  'homme-mouthWidth': require('../../assets/avatar/miniatures/homme-mouthWidth.jpg'),
  'homme-nose': require('../../assets/avatar/miniatures/homme-nose.jpg'),
  'homme-scar': require('../../assets/avatar/miniatures/homme-scar.jpg'),
  'homme-shoes': require('../../assets/avatar/miniatures/homme-shoes.jpg'),
  'homme-top': require('../../assets/avatar/miniatures/homme-top.jpg'),
};
export const sheetOf = (sex: Sex, key: string): ImageSourcePropType | undefined => SHEETS[`${sex}-${key}`];
/** Portraits des six amis du bandeau « Invitation ». */
export const FRIENDS_SHEET: ImageSourcePropType = require('../../assets/avatar/miniatures/amis.jpg');
