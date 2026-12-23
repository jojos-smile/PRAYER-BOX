import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { RoomMode } from '../domain/room';
import { ContainerColor } from '../domain/settings';
import { Bowl, RolledPaper } from './Bowl';

/** Horloge en boucle de 0 à 1. */
function useLoop(duration: number) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
  }, [t, duration]);
  return t;
}

/** Icône animée d'un type de tirage : papiers qui tombent dans un bol, ou petits bols qui s'avancent tour à tour. */
export function RoomModeIcon({ mode }: { mode: RoomMode }) {
  return mode === 'commun' ? <CommonBowlIcon /> : <PersonalBowlsIcon />;
}

function CommonBowlIcon() {
  const t = useLoop(2400);
  return (
    <View style={styles.box}>
      {[0, 1, 2].map((i) => (
        <FallingPaper key={i} t={t} index={i} />
      ))}
      <View style={{ position: 'absolute', bottom: 2, left: 7 }}>
        <Bowl count={0} label="" width={50} color="mimosa" />
      </View>
    </View>
  );
}

function FallingPaper({ t, index }: { t: SharedValue<number>; index: number }) {
  const style = useAnimatedStyle(() => {
    const p = (t.value + index / 3) % 1;
    return { opacity: p < 0.1 ? p * 10 : p > 0.75 ? 0 : 1, transform: [{ translateY: p * 42 }, { rotate: `${-30 + p * 60 + index * 25}deg` }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', top: -4, left: 14 + index * 12 }, style]}>
      <RolledPaper width={14} />
    </Animated.View>
  );
}

const TRIO: ContainerColor[] = ['rose', 'bleu', 'amande'];

function PersonalBowlsIcon() {
  const t = useLoop(3000);
  return (
    <View style={styles.box}>
      {TRIO.map((c, i) => (
        <SteppingBowl key={c} t={t} index={i} color={c} />
      ))}
    </View>
  );
}

function SteppingBowl({ t, index, color }: { t: SharedValue<number>; index: number; color: ContainerColor }) {
  const style = useAnimatedStyle(() => {
    const p = (t.value * 3 - index + 3) % 3;
    const k = p < 1 ? Math.sin(p * Math.PI) : 0;
    return { zIndex: k > 0 ? 2 : 1, transform: [{ translateY: -8 * k }, { scale: 1 + 0.5 * k }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: index * 20, top: index === 1 ? 14 : 28 }, style]}>
      <Bowl count={2} label="" width={24} color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { width: 64, height: 54 },
});
