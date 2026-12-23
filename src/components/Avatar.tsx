import { memo, useState } from 'react';
import { Image } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { AvatarConfig, eyeColorOf, HAIR_COLORS, portraitOf, SKINS } from '../domain/avatar';

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 + amount))));
  const r = c(n >> 16), g = c((n >> 8) & 255), b = c(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** Cheveux dessinés derrière le visage. */
function HairBack({ cfg, color }: { cfg: AvatarConfig; color: string }) {
  if (cfg.sex === 'homme') {
    if (cfg.hair === 'afro') return <Ellipse cx={50} cy={38} rx={33} ry={26} fill={color} />;
    return null;
  }
  switch (cfg.hair) {
    case 'crepus':
      return <Ellipse cx={50} cy={44} rx={39} ry={33} fill={color} />;
    case 'boucle':
      return (
        <G fill={color}>
          <Path d="M20 50 C20 22 36 13 50 13 C64 13 80 22 80 50 L82 84 L18 84 Z" />
          {[24, 36, 48, 60, 72, 84].map((y) => (
            <G key={y}>
              <Circle cx={19} cy={y} r={7} />
              <Circle cx={81} cy={y} r={7} />
            </G>
          ))}
        </G>
      );
    case 'lisse':
      return <Path d="M22 50 C22 22 36 14 50 14 C64 14 78 22 78 50 L80 94 L20 94 Z" fill={color} />;
    case 'attache':
      return <Circle cx={50} cy={16} r={11} fill={color} />;
    case 'court':
      return <Path d="M22 48 C22 22 36 14 50 14 C64 14 78 22 78 48 L78 72 C70 76 30 76 22 72 Z" fill={color} />;
    case 'long':
      return (
        <Path
          d="M21 50 C21 21 36 13 50 13 C64 13 79 21 79 50 C83 64 77 74 82 86 C84 92 78 96 72 96 L28 96 C22 96 16 92 18 86 C23 74 17 64 21 50 Z"
          fill={color}
        />
      );
    case 'tresses':
      return (
        <G fill={color}>
          <Path d="M23 48 C23 22 37 14 50 14 C63 14 77 22 77 48 Z" />
          {[52, 61, 70, 79, 88].map((y) => (
            <G key={y}>
              <Ellipse cx={24} cy={y} rx={5} ry={5.5} />
              <Ellipse cx={76} cy={y} rx={5} ry={5.5} />
            </G>
          ))}
        </G>
      );
    default:
      return null;
  }
}

/** Cheveux dessinés devant le visage (frange, dessus de tête). */
function HairFront({ cfg, color }: { cfg: AvatarConfig; color: string }) {
  const cap = 'M26 50 C24 28 38 18 50 18 C62 18 76 28 74 50 C72 40 66 32 50 32 C36 32 28 40 26 50 Z';
  if (cfg.sex === 'homme') {
    switch (cfg.hair) {
      case 'court':
        return <Path d={cap} fill={color} />;
      case 'degrade':
        return <Path d="M28 44 C28 28 40 22 50 22 C60 22 72 28 72 44 C68 36 60 32 50 32 C40 32 32 36 28 44 Z" fill={color} />;
      case 'afro':
        return <Path d="M27 46 C30 34 40 30 50 30 C60 30 70 34 73 46 C70 30 60 26 50 26 C40 26 30 30 27 46 Z" fill={color} />;
      case 'boucle':
        return (
          <G fill={color}>
            <Path d={cap} />
            {[[30, 38], [36, 28], [45, 22], [55, 22], [64, 28], [70, 38]].map(([x, y]) => (
              <Circle key={`${x}-${y}`} cx={x} cy={y} r={7} />
            ))}
          </G>
        );
      case 'raie':
        return (
          <G>
            <Path d="M26 50 C24 26 40 18 54 18 C66 18 76 28 74 48 C70 34 60 30 44 32 C36 34 30 40 26 50 Z" fill={color} />
            <Path d="M42 21 C40 25 39 28 40 32" stroke={shade(color, 0.6)} strokeWidth={1.2} fill="none" />
          </G>
        );
      case 'rase':
        return <Path d="M27 44 C28 28 40 23 50 23 C60 23 72 28 73 44 C68 34 60 31 50 31 C40 31 32 34 27 44 Z" fill={color} opacity={0.35} />;
      default:
        return null;
    }
  }
  switch (cfg.hair) {
    case 'crepus':
    case 'boucle':
      return <Path d={cap} fill={color} />;
    case 'lisse':
    case 'long':
      return <Path d="M26 52 C24 26 38 18 52 18 C64 18 76 26 74 50 C68 38 56 30 40 34 C34 38 29 44 26 52 Z" fill={color} />;
    case 'attache':
      return <Path d="M26 48 C25 28 38 20 50 20 C62 20 75 28 74 48 C70 36 62 30 50 30 C38 30 30 36 26 48 Z" fill={color} />;
    case 'court':
      return <Path d="M25 50 C24 28 38 18 50 18 C62 18 76 28 75 50 L74 40 C66 38 34 38 26 40 Z" fill={color} />;
    case 'tresses':
      return <Path d="M26 48 C25 28 38 20 50 20 C62 20 75 28 74 48 C70 36 62 30 50 30 C38 30 30 36 26 48 Z" fill={color} />;
    default:
      return null;
  }
}

function BeardShape({ cfg, color }: { cfg: AvatarConfig; color: string }) {
  if (cfg.sex !== 'homme' || cfg.beard === 'aucune') return null;
  const mustache = <Path d="M42 66 C45 63 49 64 50 65 C51 64 55 63 58 66 C55 67 52 67 50 66 C48 67 45 67 42 66 Z" fill={color} />;
  switch (cfg.beard) {
    case 'courte':
      return (
        <G>
          <Path d="M27 58 C29 76 40 84 50 84 C60 84 71 76 73 58 C69 70 61 76 50 76 C39 76 31 70 27 58 Z" fill={color} opacity={0.75} />
          {mustache}
        </G>
      );
    case 'bouc':
      return (
        <G>
          <Path d="M44 75 C44 83 56 83 56 75 C53 77 47 77 44 75 Z" fill={color} />
          {mustache}
        </G>
      );
    case 'pleine':
      return (
        <G>
          <Path d="M26 54 C27 80 40 90 50 90 C60 90 73 80 74 54 C70 68 62 74 58 74 C55 71 45 71 42 74 C38 74 30 68 26 54 Z" fill={color} />
          {mustache}
        </G>
      );
    default:
      return null;
  }
}

/** Avatar de l'utilisateur : portrait du personnage 3D, ou tête dessinée pour les avatars plus anciens. */
export const Avatar = memo(function Avatar({ config, size = 96, skinColor }: { config: AvatarConfig; size?: number; skinColor?: string }) {
  const portrait = portraitOf(config);
  // Si l'image ne s'affiche pas, la tête dessinée prend sa place : jamais de rond vide.
  const [broken, setBroken] = useState<string | null>(null);
  if (portrait && portrait !== broken) return <Image source={{ uri: portrait }} onError={() => setBroken(portrait)} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityIgnoresInvertColors />;
  const skin = skinColor ?? SKINS.find((s) => s.id === config.skin)?.color ?? SKINS[0].color;
  const hair = HAIR_COLORS.find((h) => h.id === config.hairColor)?.color ?? HAIR_COLORS[0].color;
  const eyes = eyeColorOf(config);
  const skinShadow = shade(skin, -0.12);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <HairBack cfg={config} color={hair} />
      <Rect x={42} y={78} width={16} height={14} rx={4} fill={skinShadow} />
      <Ellipse cx={25} cy={56} rx={4} ry={6} fill={skinShadow} />
      <Ellipse cx={75} cy={56} rx={4} ry={6} fill={skinShadow} />
      <Ellipse cx={50} cy={54} rx={24} ry={28} fill={skin} />
      <HairFront cfg={config} color={hair} />
      <Path d="M37 46 C39 44 43 44 45 46" stroke={hair} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <Path d="M55 46 C57 44 61 44 63 46" stroke={hair} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <Ellipse cx={41} cy={52} rx={3.4} ry={3.6} fill="#FFFFFF" />
      <Ellipse cx={59} cy={52} rx={3.4} ry={3.6} fill="#FFFFFF" />
      <Ellipse cx={41} cy={52} rx={2.6} ry={3.2} fill={eyes} />
      <Ellipse cx={59} cy={52} rx={2.6} ry={3.2} fill={eyes} />
      <Circle cx={41} cy={52.3} r={1.2} fill="#141414" />
      <Circle cx={59} cy={52.3} r={1.2} fill="#141414" />
      <Circle cx={42} cy={51} r={0.9} fill="#FFFFFF" />
      <Circle cx={60} cy={51} r={0.9} fill="#FFFFFF" />
      <Ellipse cx={35} cy={62} rx={4} ry={2.4} fill="#E88B7A" opacity={0.35} />
      <Ellipse cx={65} cy={62} rx={4} ry={2.4} fill="#E88B7A" opacity={0.35} />
      <Path d="M48 58 C49 60 51 60 52 58" stroke={skinShadow} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <BeardShape cfg={config} color={hair} />
      <Path d="M43 69 C46 73 54 73 57 69" stroke="#8A3B32" strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </Svg>
  );
});
