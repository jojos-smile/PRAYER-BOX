import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

const styles = StyleSheet.create({
  glow: { position: 'absolute', backgroundColor: '#FF9A3C', opacity: 0.35 },
});
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export const SWORD_W = 70;
export const SWORD_H = 200;

/** Épée dressée, entourée de flammes qui dansent (animation d'ouverture). */
export function FlamingSword({ scale = 1, fire = 'all' }: { scale?: number; fire?: 'all' | 'tip' }) {
  const w = SWORD_W * scale;
  const h = SWORD_H * scale;
  if (fire === 'tip') {
    // Une seule flamme au-dessus de la pointe de l'épée.
    return (
      <View style={{ width: w, height: h }}>
        <Flame left={w / 2 - 17 * scale} top={-40 * scale} size={34 * scale} delay={0} />
        <SwordBody w={w} h={h} />
      </View>
    );
  }
  return (
    <View style={{ width: w, height: h }}>
      {/* halo de feu derrière toute l'épée */}
      <View style={[styles.glow, { width: w * 1.1, height: h * 0.95, left: -w * 0.05, top: 0, borderRadius: w }]} />
      {BEHIND.map((f, i) => (
        <Flame key={`b${i}`} left={f.x * w} top={f.y * h} size={30 * scale * f.s} delay={f.d} />
      ))}
      <SwordBody w={w} h={h} />
      {FRONT.map((f, i) => (
        <Flame key={`f${i}`} left={f.x * w} top={f.y * h} size={18 * scale * f.s} delay={f.d} opacity={0.85} />
      ))}
    </View>
  );
}

function SwordBody({ w, h }: { w: number; h: number }) {
  return (
    <Svg width={w} height={h} viewBox="0 0 70 200" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="blade" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#E9EEF2" />
            <Stop offset="0.5" stopColor="#FFFFFF" />
            <Stop offset="0.51" stopColor="#B9C3CC" />
            <Stop offset="1" stopColor="#D5DCE2" />
          </LinearGradient>
        </Defs>
        {/* lame */}
        <Path d="M35 4 L43 26 L43 140 L27 140 L27 26 Z" fill="url(#blade)" stroke="#8D99A4" strokeWidth={1.2} />
        <Path d="M35 12 V136" stroke="#A7B2BC" strokeWidth={1} />
        {/* garde */}
        <Rect x={10} y={140} width={50} height={9} rx={4.5} fill="#C9A227" stroke="#8A6A10" strokeWidth={1} />
        {/* poignée */}
        <Rect x={30} y={149} width={10} height={34} rx={3} fill="#6B4226" />
        <Path d="M30 155 H40 M30 162 H40 M30 169 H40 M30 176 H40" stroke="#4E2F1A" strokeWidth={1.2} />
        {/* pommeau */}
        <Ellipse cx={35} cy={188} rx={7} ry={7} fill="#C9A227" stroke="#8A6A10" strokeWidth={1} />
    </Svg>
  );
}

// Flammes réparties sur toute la longueur : la lame, la garde et la poignée sont en feu.
const BEHIND = Array.from({ length: 16 }, (_, i) => {
  const row = Math.floor(i / 2);
  return { x: i % 2 ? 0.48 : 0.08, y: -0.06 + row * 0.115, s: row < 6 ? 1.05 : 0.8, d: (i * 97) % 380 };
});
const FRONT = Array.from({ length: 8 }, (_, i) => ({ x: 0.36, y: 0.02 + i * 0.1, s: 0.8 + (i % 2) * 0.25, d: (i * 131) % 380 }));

export function Flame({ left, top, size, delay, opacity = 1 }: { left: number; top: number; size: number; delay: number; opacity?: number }) {
  const f = useSharedValue(0);
  useEffect(() => {
    f.value = withDelay(delay, withRepeat(withTiming(1, { duration: 380, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [f, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: (0.75 + f.value * 0.25) * opacity,
    transform: [{ translateY: -f.value * 4 }, { scaleY: 0.85 + f.value * 0.3 }, { scaleX: 1 - f.value * 0.12 }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width: size, height: size * 1.4 }, style]}>
      <Svg width={size} height={size * 1.4} viewBox="0 0 20 28">
        <Path d="M10 1 C14 8 19 12 18 19 C17 25 13 27 10 27 C6 27 2 24 2 19 C2 14 6 12 7 6 C9 10 10 11 11 12 C12 8 11 4 10 1 Z" fill="#F57C1F" />
        <Path d="M10 10 C12 14 15 17 14 21 C13 24 11 25 10 25 C8 25 6 23 6 20 C6 17 9 16 10 10 Z" fill="#FFC93C" />
      </Svg>
    </Animated.View>
  );
}
