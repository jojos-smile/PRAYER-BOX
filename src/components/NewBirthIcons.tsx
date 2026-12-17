import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, withDelay } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const SIZE = 52;
const HEART = 'M26 44 C12 34 5 26 5 17 C5 10 10 6 16 6 C21 6 24 9 26 13 C28 9 31 6 36 6 C42 6 47 10 47 17 C47 26 40 34 26 44 Z';

/** 1. Repentance : un cœur de pierre qui devient un cœur de chair (rouge), en boucle. */
export function StoneToFleshHeart() {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(
      withSequence(withDelay(700, withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.cubic) })), withDelay(1600, withTiming(0, { duration: 500 }))),
      -1,
      false,
    );
  }, [p]);
  // Deux cœurs superposés : la pierre s'efface pendant que la chair (rouge) apparaît.
  const flesh = useAnimatedStyle(() => ({ opacity: p.value }));
  const cracks = useAnimatedStyle(() => ({ opacity: 1 - p.value }));
  const beat = useAnimatedStyle(() => ({ transform: [{ scale: 1 + Math.max(0, p.value - 0.85) * 0.8 }] }));
  return (
    <Animated.View style={[styles.box, beat]}>
      <Animated.View style={[StyleSheet.absoluteFill, cracks]}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 52 52">
          <Path d={HEART} fill="#8E9196" stroke="#5E6166" strokeWidth={1.2} />
          <Path d="M20 12 L24 20 L19 26 L25 33 M33 14 L30 22 L35 27" stroke="#55585C" strokeWidth={1.4} fill="none" strokeLinecap="round" />
          <Circle cx={14} cy={18} r={1.6} fill="#6E7175" />
          <Circle cx={38} cy={20} r={1.3} fill="#6E7175" />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, flesh]}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 52 52">
          <Path d={HEART} fill="#E0303F" stroke="#A81E2B" strokeWidth={1.2} />
          <Path d="M13 15 C14 11 17 10 19 11" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.6} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** Un maillon (anneau ovale) de chaîne. */
function Link({ rotate = 0 }: { rotate?: number }) {
  return (
    <Svg width={20} height={14} viewBox="0 0 20 14" style={{ transform: [{ rotate: `${rotate}deg` }] }}>
      <Rect x={1.5} y={2} width={17} height={10} rx={5} fill="none" stroke="#7C7F85" strokeWidth={3} />
    </Svg>
  );
}

/** 2. Baptême d'eau : une chaîne qui se brise, en boucle. */
export function BrokenChain() {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(
      withSequence(withDelay(800, withTiming(0.15, { duration: 120 })), withTiming(0, { duration: 120 }), withTiming(1, { duration: 700, easing: Easing.out(Easing.back(2)) }), withDelay(1500, withTiming(0, { duration: 500 }))),
      -1,
      false,
    );
  }, [p]);
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -p.value * 7 }, { translateY: p.value * 4 }, { rotate: `${-p.value * 25}deg` }] }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * 7 }, { translateY: p.value * 4 }, { rotate: `${p.value * 25}deg` }] }));
  const spark = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 0.3, 0.7, 1], [0, 1, 0.6, 0]), transform: [{ scale: 0.6 + p.value }] }));
  return (
    <View style={styles.box}>
      <View style={styles.chainRow}>
        <Animated.View style={[styles.half, left]}>
          <Link />
          <View style={{ marginLeft: -6 }}>
            <Link rotate={90} />
          </View>
        </Animated.View>
        <Animated.View style={[styles.half, right]}>
          <Link rotate={90} />
          <View style={{ marginLeft: -6 }}>
            <Link />
          </View>
        </Animated.View>
      </View>
      <Animated.Text style={[styles.spark, spark]}>✦</Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  chainRow: { flexDirection: 'row', alignItems: 'center' },
  half: { flexDirection: 'row', alignItems: 'center' },
  spark: { position: 'absolute', fontSize: 16, color: '#F2B33D' },
  fireGlow: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF9A3C', opacity: 0.3, top: 8 },
  fireHeart: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#FFE07A' },
  fireCore: { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: '#FF7A1A', top: 18, alignItems: 'center', justifyContent: 'center', shadowColor: '#FF8A00', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
});

/** 3. Baptême du Saint-Esprit : une boule de feu qui brûle sans cesse. */
export function FireBall() {
  return (
    <View style={styles.box}>
      <View style={styles.fireGlow} />
      {FIRE_TONGUES.map((f, i) => (
        <Tongue key={i} {...f} />
      ))}
      <View style={styles.fireCore}>
        <View style={styles.fireHeart} />
      </View>
    </View>
  );
}

const FIRE_TONGUES = [
  { x: -11, y: -6, s: 1, d: 0, r: -18 },
  { x: 0, y: -12, s: 1.2, d: 140, r: 0 },
  { x: 11, y: -6, s: 1, d: 260, r: 18 },
  { x: -6, y: -2, s: 0.8, d: 80, r: -8 },
  { x: 6, y: -2, s: 0.8, d: 200, r: 8 },
];

function Tongue({ x, y, s, d, r }: { x: number; y: number; s: number; d: number; r: number }) {
  const f = useSharedValue(0);
  useEffect(() => {
    f.value = withDelay(d, withRepeat(withTiming(1, { duration: 320, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [f, d]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.8 + f.value * 0.2,
    transform: [{ translateX: x }, { translateY: y - f.value * 4 }, { rotate: `${r + (f.value - 0.5) * 10}deg` }, { scaleY: s * (0.85 + f.value * 0.35) }, { scaleX: s * (1 - f.value * 0.15) }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <Svg width={22} height={30} viewBox="0 0 20 28">
        <Path d="M10 1 C14 8 19 12 18 19 C17 25 13 27 10 27 C6 27 2 24 2 19 C2 14 6 12 7 6 C9 10 10 11 11 12 C12 8 11 4 10 1 Z" fill="#F57C1F" />
        <Path d="M10 10 C12 14 15 17 14 21 C13 24 11 25 10 25 C8 25 6 23 6 20 C6 17 9 16 10 10 Z" fill="#FFC93C" />
      </Svg>
    </Animated.View>
  );
}
