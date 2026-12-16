import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ContainerId } from '../domain/settings';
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

/**
 * Bol de prière : un bol blanc avec ses papiers. `pulse` change → le bol réagit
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
}: {
  variant?: ContainerId;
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

  const papers = useMemo(() => {
    const r = seeded(11);
    const piggy = variant === 'tirelire';
    return Array.from({ length: Math.min(count, piggy ? 3 : 14) }, () => ({
      x: width * (piggy ? 0.4 + r() * 0.12 : 0.14 + r() * 0.62),
      y: h * (piggy ? 0.1 + r() * 0.04 : variant === 'boite' ? 0.2 + r() * 0.12 : 0.08 + r() * 0.16),
      rot: piggy ? -80 + r() * 20 : -35 + r() * 70,
      w: width * (0.11 + r() * 0.03),
    }));
  }, [count, width, h, variant]);

  return (
    <Animated.View style={[{ width, height: h }, bowlStyle]}>
      {glow && <View style={[styles.glow, { width: width * 1.2, height: h * 1.1, left: -width * 0.1, top: -h * 0.05, borderRadius: width }]} />}
      <Svg width={width} height={h} viewBox="0 0 280 190" style={StyleSheet.absoluteFill}>
        {variant === 'bol' && <Ellipse cx={140} cy={62} rx={128} ry={26} fill="#EFE9DC" stroke={colors.beigeDark} strokeWidth={2} />}
        {variant === 'boite' && (
          <>
            <Path d="M34 66 L70 12 H262 L246 66 Z" fill="#F7F3EA" stroke={colors.beigeDark} strokeWidth={2} />
            <Path d="M34 66 H246 L236 82 H44 Z" fill="#EAE3D3" />
          </>
        )}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, papersStyle]} pointerEvents="none">
        {papers.map((p, i) => (
          <View key={i} style={{ position: 'absolute', left: p.x, top: p.y }}>
            <RolledPaper width={p.w} rotate={p.rot} />
          </View>
        ))}
      </Animated.View>
      <Svg width={width} height={h} viewBox="0 0 280 190" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="bowlBody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#ECE6D8" />
          </LinearGradient>
        </Defs>
        {variant === 'bol' && (
          <>
            <Path d="M12 62 C12 74 70 88 140 88 C210 88 268 74 268 62 C268 140 210 182 140 182 C70 182 12 140 12 62 Z" fill="url(#bowlBody)" stroke={colors.beigeDark} strokeWidth={2} />
            <Path d="M40 100 C60 140 100 160 140 162" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.8} fill="none" />
            <Ellipse cx={140} cy={184} rx={46} ry={5} fill="#E3DCCB" />
          </>
        )}
        {variant === 'boite' && (
          <>
            <Rect x={30} y={74} width={220} height={108} rx={10} fill="url(#bowlBody)" stroke={colors.beigeDark} strokeWidth={2} />
            <Rect x={44} y={86} width={192} height={84} rx={6} fill="none" stroke={colors.goldLight} strokeWidth={2} />
            <Ellipse cx={140} cy={186} rx={100} ry={4} fill="#E3DCCB" />
          </>
        )}
        {variant === 'tirelire' && (
          <>
            <Ellipse cx={136} cy={176} rx={90} ry={6} fill="#E3DCCB" />
            <Rect x={70} y={150} width={22} height={30} rx={8} fill="#F1ECE1" stroke={colors.beigeDark} strokeWidth={1.5} />
            <Rect x={180} y={150} width={22} height={30} rx={8} fill="#F1ECE1" stroke={colors.beigeDark} strokeWidth={1.5} />
            <Path d="M78 52 L96 22 L110 54 Z" fill="#F7F3EA" stroke={colors.beigeDark} strokeWidth={1.5} />
            <Ellipse cx={136} cy={110} rx={112} ry={64} fill="url(#bowlBody)" stroke={colors.beigeDark} strokeWidth={2} />
            <Ellipse cx={248} cy={112} rx={16} ry={20} fill="#F4EEE3" stroke={colors.beigeDark} strokeWidth={1.5} />
            <Ellipse cx={244} cy={106} rx={2.5} ry={4} fill={colors.beigeDark} />
            <Ellipse cx={252} cy={118} rx={2.5} ry={4} fill={colors.beigeDark} />
            <Ellipse cx={210} cy={88} rx={4} ry={5} fill={colors.text} />
            <Path d="M24 100 C8 96 10 116 22 112" stroke={colors.beigeDark} strokeWidth={2} fill="none" />
            <Rect x={112} y={48} width={52} height={7} rx={3.5} fill={colors.text} opacity={0.75} />
          </>
        )}
      </Svg>
      <View style={[styles.labelWrap, { top: h * (variant === 'tirelire' ? 0.6 : variant === 'boite' ? 0.6 : 0.56) }]} pointerEvents="none">
        <Text style={[styles.label, { fontSize: Math.max(9, width * 0.05) }]}>{label}</Text>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  labelWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  label: { color: colors.gold, fontWeight: '800', letterSpacing: 1.5 },
  glow: { position: 'absolute', backgroundColor: colors.goldLight, opacity: 0.7 },
});
