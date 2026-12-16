import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated';
import { colors } from '../theme';

interface Step {
  title: string;
  text?: string;
  reference?: string;
}

/**
 * Animation de célébration plein écran : messages successifs et lumières dorées.
 * Se ferme seule après `durationMs` (ou d'un toucher).
 */
export function Celebration({ steps, durationMs, onDone, children }: { steps: Step[]; durationMs: number; onDone: () => void; children?: React.ReactNode }) {
  const [i, setI] = useState(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 6000 }), -1);
    const per = durationMs / steps.length;
    const timers = steps.slice(1).map((_, k) => setTimeout(() => setI(k + 1), per * (k + 1)));
    const end = setTimeout(onDone, durationMs);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const raysStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const step = steps[i];

  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer" style={StyleSheet.absoluteFill} onPress={onDone} />
      <Animated.View style={[styles.rays, raysStyle]} pointerEvents="none">
        {Array.from({ length: 12 }, (_, k) => (
          <View key={k} style={[styles.ray, { transform: [{ rotate: `${k * 30}deg` }, { translateY: -140 }] }]} />
        ))}
      </Animated.View>
      {children}
      <Animated.View key={i} entering={ZoomIn.duration(500)} style={styles.card} pointerEvents="none">
        <Text style={styles.title}>{step.title}</Text>
        {step.text && <Text style={styles.text}>{step.text}</Text>}
        {step.reference && <Text style={styles.ref}>{step.reference}</Text>}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,253,245,0.96)', alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  rays: { position: 'absolute', width: 1, height: 1, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 6, height: 90, borderRadius: 3, backgroundColor: colors.goldLight },
  card: { marginHorizontal: 28, padding: 24, alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '900', color: colors.gold, textAlign: 'center', letterSpacing: 0.5 },
  text: { fontSize: 17, lineHeight: 25, color: colors.text, textAlign: 'center', marginTop: 14 },
  ref: { fontSize: 15, color: colors.sageDark, marginTop: 12, fontWeight: '700' },
});
