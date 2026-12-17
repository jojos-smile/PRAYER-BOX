import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export const SWORD_W = 70;
export const SWORD_H = 200;

/** Épée dressée, entourée de flammes qui dansent (animation d'ouverture). */
export function FlamingSword({ scale = 1 }: { scale?: number }) {
  const w = SWORD_W * scale;
  const h = SWORD_H * scale;
  return (
    <View style={{ width: w, height: h }}>
      {[
        { x: 0.12, y: 0.1, s: 0.9, d: 0 },
        { x: 0.62, y: 0.16, s: 0.8, d: 120 },
        { x: 0.02, y: 0.34, s: 1, d: 240 },
        { x: 0.66, y: 0.38, s: 1, d: 60 },
        { x: 0.1, y: 0.54, s: 0.8, d: 300 },
        { x: 0.58, y: 0.58, s: 0.75, d: 180 },
      ].map((f, i) => (
        <Flame key={i} left={f.x * w} top={f.y * h} size={26 * scale * f.s} delay={f.d} />
      ))}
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
    </View>
  );
}

function Flame({ left, top, size, delay }: { left: number; top: number; size: number; delay: number }) {
  const f = useSharedValue(0);
  useEffect(() => {
    f.value = withDelay(delay, withRepeat(withTiming(1, { duration: 380, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [f, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.75 + f.value * 0.25,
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
