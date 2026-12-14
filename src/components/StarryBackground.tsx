import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme';

function seeded(n: number) {
  let s = n;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function ShootingStar({ delay, top, width }: { delay: number; top: number; width: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 0 }), withDelay(9000, withTiming(0, { duration: 0 }))), -1),
    );
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : Math.sin(t.value * Math.PI) * 0.8,
    transform: [{ translateX: -80 + t.value * (width * 0.6) }, { translateY: t.value * 120 }, { rotate: '25deg' }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.shooting, { top }, style]} />;
}

/** Fond blanc légèrement étoilé, avec de discrètes étoiles filantes. Léger : quelques vues seulement. */
export const StarryBackground = memo(function StarryBackground({ shooting = true }: { shooting?: boolean }) {
  const { width, height } = useWindowDimensions();
  const stars = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 28 }, () => ({ x: r() * width, y: r() * height, s: 1.5 + r() * 2.5, o: 0.25 + r() * 0.5 }));
  }, [width, height]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {stars.map((st, i) => (
        <View
          key={i}
          style={{ position: 'absolute', left: st.x, top: st.y, width: st.s, height: st.s, borderRadius: st.s, backgroundColor: colors.gold, opacity: st.o }}
        />
      ))}
      {shooting && (
        <>
          <ShootingStar delay={1500} top={height * 0.12} width={width} />
          <ShootingStar delay={6500} top={height * 0.32} width={width} />
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  shooting: { position: 'absolute', left: 0, width: 70, height: 2, borderRadius: 2, backgroundColor: colors.goldLight },
});
