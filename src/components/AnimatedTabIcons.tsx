import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolateColor, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { INVITE_COLORS } from '../domain/settings';
import { BowlIcon, CalendarIcon, PersonIcon, WheelIcon } from './TabIcons';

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

const HOPS = INVITE_COLORS.length;
const HOP_STOPS = Array.from({ length: HOPS + 1 }, (_, i) => i);

/** « Invitation » : le bonhomme rebondit une fois, pendant que le « + » saute 3 secondes en changeant de couleur à chaque bond. */
export function JumpingInviteIcon({ color, trigger }: { color: string; trigger: number }) {
  const t = useSharedValue(0); // nombre de bonds effectués
  const on = useSharedValue(0);
  const hop = useSharedValue(0); // hauteur du bonhomme : négative quand il se tasse
  useEffect(() => {
    if (!trigger) return;
    t.value = 0;
    on.value = 1;
    t.value = withTiming(HOPS, { duration: 3000, easing: Easing.linear });
    on.value = withDelay(3000, withTiming(0, { duration: 1 }));
    hop.value = withSequence(
      withTiming(-0.25, { duration: 110, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 230, easing: Easing.out(Easing.quad) }),
      withTiming(-0.2, { duration: 230, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: 140, easing: Easing.out(Easing.quad) }),
    );
  }, [trigger, t, on, hop]);
  const person = useAnimatedStyle(() => {
    const squash = Math.min(0, hop.value);
    return { transform: [{ translateY: -10 * Math.max(0, hop.value) - squash * 5 }, { scaleX: 1 - squash * 0.5 }, { scaleY: 1 + squash * 0.7 }] };
  });
  const plus = useAnimatedStyle(() => {
    const jump = Math.abs(Math.sin(t.value * Math.PI)) * on.value;
    return { transform: [{ translateY: -13 * jump }, { rotate: `${t.value * 90}deg` }, { scale: 1 + 0.45 * jump }] };
  });
  const tint = useAnimatedStyle(() => ({ backgroundColor: on.value ? interpolateColor(t.value, HOP_STOPS, [...INVITE_COLORS, color]) : color }));
  return (
    <View>
      <Animated.View style={person}>
        <PersonIcon color={color} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.plus, plus]}>
        <Animated.View style={[styles.plusH, tint]} />
        <Animated.View style={[styles.plusV, tint]} />
      </Animated.View>
    </View>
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
  plus: { position: 'absolute', left: 16, top: 7, width: 9, height: 9 },
  plusH: { position: 'absolute', left: 0, top: 3.5, width: 9, height: 2.2, borderRadius: 1.1 },
  plusV: { position: 'absolute', left: 3.4, top: 0, width: 2.2, height: 9, borderRadius: 1.1 },
  sparkOrigin: { position: 'absolute', left: 13, top: 13, width: 0, height: 0 },
  spark: { position: 'absolute', width: 7, height: 7, borderRadius: 3.5, left: -3.5, top: -3.5 },
});
