import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

const CYCLE_MS = 2600;

/**
 * Titre frappé par des éclairs, à gauche puis à droite. Deux éclats par cycle de 2,6 s seulement :
 * au-delà de trois par seconde, des flashs peuvent être dangereux pour les personnes épileptiques.
 */
export function LightningTitle({ text }: { text: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: CYCLE_MS, easing: Easing.linear }), -1, false);
  }, [t]);
  const left = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0, 0.04, 0.2, 0.3, 1], [0, 1, 0.8, 0, 0]), transform: [{ scaleY: interpolate(t.value, [0, 0.05, 1], [0.2, 1, 1]) }] }));
  const right = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0, 0.5, 0.54, 0.7, 0.8, 1], [0, 0, 1, 0.8, 0, 0]), transform: [{ scaleX: -1 }, { scaleY: interpolate(t.value, [0, 0.5, 0.55, 1], [0.2, 0.2, 1, 1]) }] }));
  const halo = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0, 0.05, 0.3, 0.5, 0.55, 0.8, 1], [0, 0.55, 0, 0, 0.55, 0, 0]) }));
  const title = useAnimatedStyle(() => ({ color: interpolateColor(t.value, [0, 0.05, 0.3, 0.5, 0.55, 0.8, 1], [colors.text, '#C98A00', colors.text, colors.text, '#C98A00', colors.text, colors.text]) }));
  return (
    <View style={styles.wrap}>
      <Animated.View pointerEvents="none" style={[styles.halo, halo]} />
      <Animated.View pointerEvents="none" style={[styles.bolt, { left: 0 }, left]}>
        <Bolt />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.bolt, { right: 0 }, right]}>
        <Bolt />
      </Animated.View>
      <Animated.Text accessibilityRole="header" style={[styles.title, title]}>
        {text}
      </Animated.Text>
    </View>
  );
}

function Bolt() {
  return (
    <Svg width={56} height={120} viewBox="0 0 56 120">
      <Path d="M34 0 L10 58 H26 L14 118 L50 46 H31 L46 0 Z" fill="#FFD94A" stroke="#E09B00" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M22 58 L6 78 L14 80 L2 100" stroke="#FFD94A" strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 130, justifyContent: 'center', marginBottom: 8 },
  halo: { position: 'absolute', left: 20, right: 20, top: 15, bottom: 15, borderRadius: 60, backgroundColor: '#FFF0A8' },
  bolt: { position: 'absolute', top: 4, transformOrigin: 'top' },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
});
