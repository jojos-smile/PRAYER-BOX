import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors } from '../theme';
import { Flame } from './FlamingSword';

const FALL_MS = 620;

/** Un mot dont chaque lettre est apportée par une flamme tombée du ciel. */
export function FireLetters({ text, startAt, step, fall }: {
  text: string;
  /** Départ de la première flamme, puis écart entre deux lettres (ms). */
  startAt: number;
  step: number;
  /** Hauteur de chute : jusqu'en haut de l'écran. */
  fall: number;
}) {
  let n = 0;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text} style={styles.row}>
      {text.split('').map((c, i) => (c === ' ' ? <View key={i} style={{ width: 14 }} /> : <FireLetter key={i} letter={c} delay={startAt + step * n++} fall={fall} />))}
    </View>
  );
}

function FireLetter({ letter, delay, fall }: { letter: string; delay: number; fall: number }) {
  const t = useSharedValue(0); // 0 en haut de l'écran → 1 posée
  const burn = useSharedValue(0); // 0 la lettre s'enflamme → 1 devenue or
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration: FALL_MS, easing: Easing.in(Easing.quad) }));
    burn.value = withDelay(delay + FALL_MS, withTiming(1, { duration: 900 }));
  }, [t, burn, delay]);
  const flame = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : interpolate(burn.value, [0, 0.5, 1], [1, 0.9, 0]),
    transform: [{ translateY: -fall * (1 - t.value) }, { scale: interpolate(burn.value, [0, 0.15, 1], [1, 1.5, 0.7]) }],
  }));
  const text = useAnimatedStyle(() => ({
    opacity: interpolate(burn.value, [0, 0.12], [0, 1], 'clamp'),
    color: interpolateColor(burn.value, [0, 0.35, 1], ['#FF5A1F', '#FF9A3C', colors.gold]),
    transform: [{ scale: interpolate(burn.value, [0, 0.15, 0.4], [0.4, 1.25, 1], 'clamp') }],
  }));
  return (
    <View>
      <Animated.Text style={[styles.letter, text]}>{letter}</Animated.Text>
      <Animated.View pointerEvents="none" style={[styles.flame, flame]}>
        <Flame left={0} top={0} size={30} delay={0} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  letter: { fontSize: 34, fontWeight: '800', marginHorizontal: 2, color: colors.gold },
  flame: { position: 'absolute', left: '50%', marginLeft: -15, top: -6, width: 30, height: 42 },
});
