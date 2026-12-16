import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

const STARS = 6;

/**
 * Croix jaune de « Ma journée ». Quand elle vient d'être cochée (`burst`),
 * elle tourne en grossissant et des petites étoiles jaillissent autour.
 */
export function StarCross({ color, burst }: { color: string; burst: boolean }) {
  const s = useSharedValue(burst ? 0 : 1);
  const t = useSharedValue(0);
  useEffect(() => {
    if (!burst) return;
    s.value = withSequence(withTiming(1.5, { duration: 220, easing: Easing.out(Easing.back(2)) }), withSpring(1));
    t.value = withDelay(80, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
  }, [burst, s, t]);
  const crossStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${(1 - Math.min(1, s.value)) * -180}deg` }] }));
  return (
    <View style={styles.wrap} pointerEvents="none">
      {burst && Array.from({ length: STARS }, (_, i) => <Star key={i} index={i} t={t} />)}
      <Animated.Text style={[styles.cross, { color }, crossStyle]}>✕</Animated.Text>
    </View>
  );
}

function Star({ index, t }: { index: number; t: SharedValue<number> }) {
  const a = (index / STARS) * Math.PI * 2 - Math.PI / 2;
  const style = useAnimatedStyle(() => ({
    opacity: t.value > 0 && t.value < 1 ? 1 - t.value : 0,
    transform: [{ translateX: Math.cos(a) * 15 * t.value }, { translateY: Math.sin(a) * 15 * t.value }, { scale: 0.6 + t.value * 0.6 }, { rotate: `${t.value * 120}deg` }],
  }));
  return <Animated.Text style={[styles.star, style]}>★</Animated.Text>;
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', width: 34, height: 34 },
  cross: { fontSize: 20, fontWeight: '900' },
  star: { position: 'absolute', fontSize: 9, color: '#F5C518' },
});
