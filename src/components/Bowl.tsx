import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ContainerColor, containerColor, ContainerId } from '../domain/settings';
import { colors } from '../theme';

function seeded(n: number) {
  let s = n;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

/** Petit papier enroulé (vu dans le bol). */
export function RolledPaper({ width = 34, rotate = 0 }: { width?: number; rotate?: number }) {
  return (
    <View style={{ transform: [{ rotate: `${rotate}deg` }] }}>
      <Svg width={width} height={width * 0.38} viewBox="0 0 40 15">
        <Rect x={1} y={1} width={38} height={13} rx={6.5} fill="#FFFBEF" stroke={colors.beigeDark} strokeWidth={1} />
        <Ellipse cx={34} cy={7.5} rx={4} ry={6} fill="#F3E9D2" stroke={colors.beigeDark} strokeWidth={0.8} />
        <Path d="M8 7.5h20" stroke={colors.goldLight} strokeWidth={1.2} />
      </Svg>
    </View>
  );
}

/** Zone où les papiers apparaissent, pour chaque contenant (fractions de la taille). */
const PAPER_ZONES: Record<ContainerId, { x: [number, number]; y: [number, number]; rot: [number, number]; max: number; front: boolean }> = {
  bol: { x: [0.14, 0.62], y: [0.08, 0.16], rot: [-35, 70], max: 14, front: false },
  boite: { x: [0.14, 0.62], y: [0.2, 0.12], rot: [-35, 70], max: 14, front: false },
  tirelire: { x: [0.4, 0.12], y: [0.1, 0.04], rot: [-80, 20], max: 3, front: false },
  coeur: { x: [0.3, 0.32], y: [0.02, 0.1], rot: [-60, 120], max: 8, front: false },
  bible: { x: [0.22, 0.5], y: [0.06, 0.12], rot: [-100, 20], max: 6, front: false },
  coffre: { x: [0.42, 0.1], y: [0.02, 0.04], rot: [-95, 10], max: 3, front: false },
  'tirelire-bois': { x: [0.42, 0.1], y: [0.06, 0.04], rot: [-95, 10], max: 3, front: false },
  verre: { x: [0.36, 0.2], y: [0.5, 0.3], rot: [-40, 80], max: 10, front: true },
  assiette: { x: [0.2, 0.5], y: [0.3, 0.2], rot: [-40, 80], max: 12, front: true },
  bouteille: { x: [0.42, 0.06], y: [0.72, 0.12], rot: [-100, 20], max: 8, front: true },
};

/** Fonce une couleur #RRGGBB (k entre 0 et 1). */
function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.round(c * (1 - k)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Contenant des prières (10 formes, 7 couleurs). `pulse` change → il réagit
 * (dépôt d'un papier) ; `shaking` → les papiers bougent (tirage).
 */
export const Bowl = memo(function Bowl({
  count,
  label,
  width = 280,
  pulse = 0,
  shaking = false,
  glow = false,
  variant = 'bol',
  color = 'blanc',
}: {
  variant?: ContainerId;
  color?: ContainerColor;
  count: number;
  label: string;
  width?: number;
  pulse?: number;
  shaking?: boolean;
  glow?: boolean;
}) {
  const h = width * 0.68;
  const wobble = useSharedValue(0);
  const jiggle = useSharedValue(0);
  const c = containerColor(color);
  const fill = c.fill;
  const edge = c.edge;
  const dark = shade(fill, 0.08);
  const gid = `body-${variant}-${color}`;
  const lightText = color === 'vert-fonce';

  useEffect(() => {
    if (pulse > 0) wobble.value = withSequence(withTiming(1, { duration: 90 }), withTiming(-1, { duration: 120 }), withSpring(0));
  }, [pulse, wobble]);

  useEffect(() => {
    if (!shaking) return;
    jiggle.value = withSequence(
      ...Array.from({ length: 6 }, (_, i) => withTiming(i % 2 ? -1 : 1, { duration: 110 })),
      withSpring(0),
    );
  }, [shaking, jiggle]);

  const bowlStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wobble.value * 3 + jiggle.value * 2}deg` }, { scale: 1 + Math.abs(wobble.value) * 0.03 }] }));
  const papersStyle = useAnimatedStyle(() => ({ transform: [{ translateX: jiggle.value * 5 }, { translateY: -Math.abs(jiggle.value) * 6 }] }));

  const zone = PAPER_ZONES[variant] ?? PAPER_ZONES.bol;
  const papers = useMemo(() => {
    const r = seeded(11);
    return Array.from({ length: Math.min(count, zone.max) }, () => ({
      x: width * (zone.x[0] + r() * zone.x[1]),
      y: h * (zone.y[0] + r() * zone.y[1]),
      rot: zone.rot[0] + r() * zone.rot[1],
      w: width * (0.11 + r() * 0.03),
    }));
  }, [count, width, h, zone]);

  const paperLayer = (
    <Animated.View style={[StyleSheet.absoluteFill, papersStyle]} pointerEvents="none">
      {papers.map((p, i) => (
        <View key={i} style={{ position: 'absolute', left: p.x, top: p.y }}>
          <RolledPaper width={p.w} rotate={p.rot} />
        </View>
      ))}
    </Animated.View>
  );

  const labelTop: Partial<Record<ContainerId, number>> = { tirelire: 0.6, boite: 0.6, coeur: 0.5, bible: 0.8, coffre: 0.78, 'tirelire-bois': 0.6, verre: 0.3, assiette: 0.75, bouteille: 0.6 };

  return (
    <Animated.View style={[{ width, height: h }, bowlStyle]}>
      {glow && <View style={[styles.glow, { width: width * 1.2, height: h * 1.1, left: -width * 0.1, top: -h * 0.05, borderRadius: width }]} />}
      {/* Arrière-plan du contenant (derrière les papiers) */}
      <Svg width={width} height={h} viewBox="0 0 280 190" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={fill} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        {variant === 'bol' && <Ellipse cx={140} cy={62} rx={128} ry={26} fill={dark} stroke={edge} strokeWidth={2} />}
        {variant === 'boite' && (
          <>
            <Path d="M34 66 L70 12 H262 L246 66 Z" fill={fill} stroke={edge} strokeWidth={2} />
            <Path d="M34 66 H246 L236 82 H44 Z" fill={dark} />
          </>
        )}
        {variant === 'verre' && <Ellipse cx={140} cy={30} rx={58} ry={10} fill="none" stroke={edge} strokeWidth={2} opacity={0.7} />}
        {variant === 'assiette' && (
          <>
            <Ellipse cx={140} cy={118} rx={132} ry={50} fill={`url(#${gid})`} stroke={edge} strokeWidth={2} />
            <Ellipse cx={140} cy={116} rx={92} ry={32} fill={dark} stroke={edge} strokeWidth={1.2} opacity={0.6} />
          </>
        )}
      </Svg>
      {!zone.front && paperLayer}
      {/* Avant du contenant (devant les papiers, sauf contenants transparents) */}
      <Svg width={width} height={h} viewBox="0 0 280 190" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={`${gid}-f`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={fill} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        {variant === 'bol' && (
          <>
            <Path d="M12 62 C12 74 70 88 140 88 C210 88 268 74 268 62 C268 140 210 182 140 182 C70 182 12 140 12 62 Z" fill={`url(#${gid}-f)`} stroke={edge} strokeWidth={2} />
            <Path d="M40 100 C60 140 100 160 140 162" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.6} fill="none" />
            <Ellipse cx={140} cy={184} rx={46} ry={5} fill={edge} opacity={0.6} />
          </>
        )}
        {variant === 'boite' && (
          <>
            <Rect x={30} y={74} width={220} height={108} rx={10} fill={`url(#${gid}-f)`} stroke={edge} strokeWidth={2} />
            <Rect x={44} y={86} width={192} height={84} rx={6} fill="none" stroke={colors.goldLight} strokeWidth={2} />
            <Ellipse cx={140} cy={186} rx={100} ry={4} fill={edge} opacity={0.6} />
          </>
        )}
        {variant === 'tirelire' && (
          <>
            <Ellipse cx={136} cy={176} rx={90} ry={6} fill={edge} opacity={0.6} />
            <Rect x={70} y={150} width={22} height={30} rx={8} fill={dark} stroke={edge} strokeWidth={1.5} />
            <Rect x={180} y={150} width={22} height={30} rx={8} fill={dark} stroke={edge} strokeWidth={1.5} />
            <Path d="M78 52 L96 22 L110 54 Z" fill={fill} stroke={edge} strokeWidth={1.5} />
            <Ellipse cx={136} cy={110} rx={112} ry={64} fill={`url(#${gid}-f)`} stroke={edge} strokeWidth={2} />
            <Ellipse cx={248} cy={112} rx={16} ry={20} fill={dark} stroke={edge} strokeWidth={1.5} />
            <Ellipse cx={244} cy={106} rx={2.5} ry={4} fill={edge} />
            <Ellipse cx={252} cy={118} rx={2.5} ry={4} fill={edge} />
            <Ellipse cx={210} cy={88} rx={4} ry={5} fill={colors.text} />
            <Path d="M24 100 C8 96 10 116 22 112" stroke={edge} strokeWidth={2} fill="none" />
            <Rect x={112} y={48} width={52} height={7} rx={3.5} fill={colors.text} opacity={0.75} />
          </>
        )}
        {variant === 'coeur' && (
          <>
            <Path d="M140 186 C70 146 22 116 22 74 C22 44 46 26 76 26 C106 26 128 42 140 62 C152 42 174 26 204 26 C234 26 258 44 258 74 C258 116 210 146 140 186 Z" fill={`url(#${gid}-f)`} stroke={edge} strokeWidth={2.5} />
            <Path d="M140 62 V186" stroke={colors.gold} strokeWidth={4} opacity={0.7} />
            <Path d="M50 80 C60 60 80 56 96 60" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.6} fill="none" />
          </>
        )}
        {variant === 'bible' && (
          <>
            <Rect x={40} y={34} width={200} height={150} rx={10} fill={`url(#${gid}-f)`} stroke={edge} strokeWidth={2.5} />
            <Rect x={226} y={40} width={10} height={138} rx={3} fill="#FFFDF6" stroke={edge} strokeWidth={1} />
            <Rect x={40} y={34} width={18} height={150} rx={8} fill={dark} stroke={edge} strokeWidth={1.5} />
            <Path d="M146 66 V146 M120 92 H172" stroke={colors.gold} strokeWidth={8} strokeLinecap="round" />
            <Path d="M110 168 Q140 176 170 168" stroke={colors.gold} strokeWidth={2} fill="none" opacity={0.7} />
          </>
        )}
        {variant === 'coffre' && (
          <>
            <Rect x={54} y={20} width={172} height={156} rx={12} fill={`url(#${gid}-f)`} stroke={edge} strokeWidth={2.5} />
            <Rect x={68} y={34} width={144} height={128} rx={8} fill="none" stroke={edge} strokeWidth={2} />
            <Rect x={112} y={26} width={56} height={6} rx={3} fill={colors.text} opacity={0.75} />
            <Ellipse cx={140} cy={104} rx={30} ry={30} fill={dark} stroke={edge} strokeWidth={3} />
            <Ellipse cx={140} cy={104} rx={8} ry={8} fill={colors.gold} />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <Rect key={a} x={138} y={76} width={4} height={8} fill={edge} transform={`rotate(${a} 140 104)`} />
            ))}
            <Rect x={192} y={88} width={10} height={34} rx={5} fill={colors.gold} />
            <Rect x={64} y={176} width={22} height={10} rx={3} fill={edge} />
            <Rect x={194} y={176} width={22} height={10} rx={3} fill={edge} />
          </>
        )}
        {variant === 'tirelire-bois' && (
          <>
            <Path d="M50 70 L140 30 L230 70 V178 H50 Z" fill={`url(#${gid}-f)`} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
            {[92, 116, 140, 164].map((y) => (
              <Path key={y} d={`M54 ${y} C110 ${y - 6} 170 ${y + 6} 226 ${y}`} stroke={edge} strokeWidth={1.5} fill="none" opacity={0.7} />
            ))}
            <Rect x={112} y={52} width={56} height={7} rx={3.5} fill={colors.text} opacity={0.75} />
            <Ellipse cx={140} cy={182} rx={96} ry={4} fill={edge} opacity={0.6} />
          </>
        )}
        {variant === 'verre' && (
          <>
            <Path d="M82 30 L100 178 H180 L198 30" fill={fill} fillOpacity={0.25} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
            <Path d="M84 30 Q140 44 196 30" stroke={edge} strokeWidth={2} fill="none" />
            <Path d="M100 50 L112 160" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
            <Ellipse cx={140} cy={178} rx={40} ry={5} fill={edge} opacity={0.6} />
          </>
        )}
        {variant === 'assiette' && <Path d="M8 118 C20 160 260 160 272 118" stroke={edge} strokeWidth={2} fill="none" />}
        {variant === 'bouteille' && (
          <>
            <Rect x={124} y={8} width={32} height={16} rx={4} fill={'#7FB6E0'} stroke={edge} strokeWidth={1.5} />
            <Path d="M128 24 V44 C128 56 104 60 104 80 V176 C104 182 108 186 114 186 H166 C172 186 176 182 176 176 V80 C176 60 152 56 152 44 V24 Z" fill={fill} fillOpacity={0.25} stroke={edge} strokeWidth={2.5} />
            <Rect x={104} y={104} width={72} height={30} fill={fill} fillOpacity={0.6} stroke={edge} strokeWidth={1} />
            <Path d="M114 86 V170" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
          </>
        )}
      </Svg>
      {zone.front && paperLayer}
      <View style={[styles.labelWrap, { top: h * (labelTop[variant] ?? 0.56) }]} pointerEvents="none">
        <Text style={[styles.label, { fontSize: Math.max(9, width * 0.05) }, lightText && { color: colors.goldLight }]}>{label}</Text>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  labelWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  label: { color: colors.gold, fontWeight: '800', letterSpacing: 1.5 },
  glow: { position: 'absolute', backgroundColor: colors.goldLight, opacity: 0.7 },
});
