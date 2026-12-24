import { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

export const HAT_WIDTH = 50;
const HAT_HEIGHT = 34;
const CYCLE_MS = 2600;

/** Arcs électriques : tracé et moment du cycle où chacun jaillit. */
const ARCS = [
  { at: 0.05, d: 'M9 25 L4 20 L8 17 L3 11' },
  { at: 0.3, d: 'M41 25 L46 20 L42 16 L47 10' },
  { at: 0.55, d: 'M17 5 L21 2 L25 6 L30 1 L34 5' },
];

/** Chapeau de l'hôte : haut-de-forme au ruban doré, parcouru de petits éclairs. */
export function HostHat({ style }: { style?: ViewStyle }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: CYCLE_MS, easing: Easing.linear }), -1, false);
  }, [t]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.45 + 0.45 * Math.sin(t.value * Math.PI * 2) ** 2 }));
  // Petit frisson quand l'arc du dessus passe.
  const shiver = useAnimatedStyle(() => {
    const p = (t.value - ARCS[2].at) / 0.16;
    return { transform: [{ rotate: p > 0 && p < 1 ? `${Math.sin(p * Math.PI * 4) * 3 * (1 - p)}deg` : '0deg' }] };
  });
  return (
    <View pointerEvents="none" style={[styles.box, style]}>
      <Animated.View style={[styles.glow, glow]}>
        <Svg width={66} height={50}>
          <Defs>
            <RadialGradient id="halo-chapeau" cx="50%" cy="50%" r="50%">
              <Stop offset="0.35" stopColor="#6FCBFF" stopOpacity={0.95} />
              <Stop offset="1" stopColor="#6FCBFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={33} cy={25} rx={33} ry={25} fill="url(#halo-chapeau)" />
        </Svg>
      </Animated.View>
      <Animated.View style={shiver}>
        <Svg width={HAT_WIDTH} height={HAT_HEIGHT} viewBox="0 0 50 34">
          <Defs>
            <LinearGradient id="feutre" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#1B2350" />
              <Stop offset="0.4" stopColor="#43539E" />
              <Stop offset="1" stopColor="#161C42" />
            </LinearGradient>
          </Defs>
          <Path d="M13 8 C13 5 37 5 37 8 L35 27 H15 Z" fill="url(#feutre)" />
          <Ellipse cx={25} cy={8} rx={12} ry={2.4} fill="#5666B4" />
          <Path d="M14.2 19.5 C20 21.6 30 21.6 35.8 19.5 L35.2 25.5 C30 27.6 20 27.6 14.8 25.5 Z" fill="#E3B936" />
          <Path d="M6 26 C12 30.5 38 30.5 44 26 C46 29.5 38 33 25 33 C12 33 4 29.5 6 26 Z" fill="url(#feutre)" stroke="#5666B4" strokeWidth={0.6} />
          <Path d="M27 14.5 L20.5 23 H24.4 L22.6 30 L30 20.6 H25.8 Z" fill="#FFF6C2" stroke="#8A6A10" strokeWidth={0.7} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      {ARCS.map((a) => (
        <Arc key={a.at} t={t} at={a.at} d={a.d} />
      ))}
    </View>
  );
}

function Arc({ t, at, d }: { t: SharedValue<number>; at: number; d: string }) {
  const style = useAnimatedStyle(() => {
    // S'allume d'un coup, puis s'éteint en douceur : pas de clignotement rapide.
    const p = (t.value - at) / 0.2;
    return { opacity: p > 0 && p < 1 ? 1 - p * p : 0 };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={HAT_WIDTH} height={HAT_HEIGHT} viewBox="0 0 50 34">
        <Path d={d} stroke="#3FB6FF" strokeWidth={3.4} opacity={0.55} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <Path d={d} stroke="#F4FCFF" strokeWidth={1.4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { width: HAT_WIDTH, height: HAT_HEIGHT },
  glow: { position: 'absolute', left: -8, top: -9 },
});
