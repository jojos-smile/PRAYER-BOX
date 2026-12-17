import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

/** Pointe de la plume dans le dessin (coordonnées du viewBox 0 0 80 80). */
export const PEN_TIP = { x: 4, y: 76 };
export const HAND_SIZE = 80;

/** Main métisse tenant un stylo plume noir (la pointe de la plume est en bas à gauche). */
export function WritingHand({ size = HAND_SIZE }: { size?: number }) {
  const skin = '#C68E5F';
  const shade = '#A8724A';
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      {/* stylo plume : corps noir, bague dorée, plume dorée */}
      <Path d="M4 76 L10 64 L14 68 Z" fill="#C9A227" stroke="#8A6A10" strokeWidth={0.6} />
      <Path d="M7 70 L11 66" stroke="#5A4405" strokeWidth={0.6} />
      <Rect x={10} y={56} width={8} height={48} rx={4} fill="#1C1C1E" transform="rotate(45 14 60) translate(0 -42)" />
      <Rect x={10} y={54} width={8} height={4} fill="#C9A227" transform="rotate(45 14 60) translate(0 -2)" />
      {/* main */}
      <Ellipse cx={46} cy={44} rx={22} ry={17} fill={skin} />
      <Ellipse cx={58} cy={56} rx={16} ry={13} fill={skin} />
      {/* doigts repliés sous le stylo */}
      <Ellipse cx={28} cy={52} rx={8} ry={5} fill={skin} stroke={shade} strokeWidth={1} transform="rotate(-30 28 52)" />
      <Ellipse cx={34} cy={58} rx={7} ry={4.5} fill={skin} stroke={shade} strokeWidth={1} transform="rotate(-20 34 58)" />
      {/* index posé sur le stylo */}
      <Path d="M44 34 C36 36 28 42 22 50 C20 53 23 55 26 53 C32 47 40 42 48 40 Z" fill={skin} stroke={shade} strokeWidth={1} />
      {/* pouce */}
      <Path d="M30 40 C26 42 22 46 21 50 C21 52 24 52 26 49 C28 46 31 44 34 43 Z" fill={skin} stroke={shade} strokeWidth={1} />
      {/* poignet / manche */}
      <Path d="M62 34 C70 36 78 44 80 52 L80 80 L66 80 C64 70 60 64 56 60 Z" fill="#F3EEE4" stroke="#D9D0BF" strokeWidth={1} />
    </Svg>
  );
}
