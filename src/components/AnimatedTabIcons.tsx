import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { BowlIcon, CalendarIcon, InviteIcon, WheelIcon } from './TabIcons';

/** « Mes sujets » : l'icône bouge de gauche à droite pendant 2 secondes à chaque appui. */
export function SwayingBowlIcon({ color, trigger }: { color: string; trigger: number }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (!trigger) return;
    const swing = Array.from({ length: 8 }, (_, i) => withTiming(i % 2 ? -1 : 1, { duration: 235, easing: Easing.inOut(Easing.sin) }));
    x.value = withSequence(...swing, withTiming(0, { duration: 120 }));
  }, [trigger, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 7 }, { rotate: `${x.value * 8}deg` }] }));
  return (
    <Animated.View style={style}>
      <BowlIcon color={color} />
    </Animated.View>
  );
}

/** « Mes défis » : la roue tourne seule pendant 2 secondes à chaque appui. */
export function SpinningWheelIcon({ color, trigger }: { color: string; trigger: number }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (!trigger) return;
    r.value = 0;
    r.value = withTiming(720, { duration: 2000, easing: Easing.out(Easing.cubic) });
  }, [trigger, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={style}>
      <WheelIcon color={color} />
    </Animated.View>
  );
}

/** « Invitation » : l'icône fait signe (trois petits bonds) à chaque appui. */
export function WavingInviteIcon({ color, trigger }: { color: string; trigger: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    if (!trigger) return;
    y.value = withSequence(...Array.from({ length: 6 }, (_, i) => withTiming(i % 2 ? 0 : 1, { duration: 180, easing: Easing.inOut(Easing.quad) })));
  }, [trigger, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -6 * y.value }, { scale: 1 + 0.1 * y.value }] }));
  return (
    <Animated.View style={style}>
      <InviteIcon color={color} />
    </Animated.View>
  );
}

const SPARK_COLORS = ['#F2B33D', '#E85D4A', '#5BA4E6', '#7DB377', '#C77DD6', '#F7D046'];
const SPARKS = 14;

/** « Ma journée » : un petit feu d'artifice jaillit de l'icône pendant 3 secondes à chaque appui. */
export function FireworksCalendarIcon({ color, trigger }: { color: string; trigger: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!trigger) return;
    t.value = 0;
    // Trois salves en 3 secondes.
    t.value = withSequence(
      withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 0 }),
    );
  }, [trigger, t]);
  return (
    <View>
      <CalendarIcon color={color} />
      <View pointerEvents="none" style={styles.sparkOrigin}>
        {Array.from({ length: SPARKS }, (_, i) => (
          <Spark key={i} index={i} t={t} />
        ))}
      </View>
    </View>
  );
}

function Spark({ index, t }: { index: number; t: SharedValue<number> }) {
  const a = (index / SPARKS) * Math.PI * 2;
  const dist = 26 + (index % 3) * 9;
  const style = useAnimatedStyle(() => ({
    opacity: t.value > 0 && t.value < 1 ? 1 - t.value * 0.9 : 0,
    transform: [
      { translateX: Math.cos(a) * dist * t.value },
      { translateY: Math.sin(a) * dist * t.value - 10 * t.value + 14 * t.value * t.value },
      { scale: 1 - t.value * 0.5 },
    ],
  }));
  return <Animated.View style={[styles.spark, { backgroundColor: SPARK_COLORS[index % SPARK_COLORS.length] }, style]} />;
}

const styles = StyleSheet.create({
  sparkOrigin: { position: 'absolute', left: 13, top: 13, width: 0, height: 0 },
  spark: { position: 'absolute', width: 7, height: 7, borderRadius: 3.5, left: -3.5, top: -3.5 },
});
