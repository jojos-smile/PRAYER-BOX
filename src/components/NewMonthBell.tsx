import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { hasSpun } from '../domain/challengeState';
import { monthKey } from '../domain/dates';
import { useAppState } from '../state/AppState';
import { loadBellMonth, saveBellMonth } from '../storage/challenges';
import { colors, radius } from '../theme';

/** Cloche animée au début d'un nouveau mois : « TES NOUVEAUX DÉFIS SONT DISPONIBLES ! » */
export function NewMonthBell({ top, delayMs = 3800 }: { top: number; delayMs?: number }) {
  const { session, entries } = useAppState();
  const uid = session?.user.id;
  const month = monthKey(new Date());
  const [visible, setVisible] = useState(false);
  const swing = useSharedValue(0);

  useEffect(() => {
    if (!uid || hasSpun(entries, month) || loadBellMonth(uid) === month) return;
    const t = setTimeout(() => {
      setVisible(true);
      swing.value = withRepeat(withSequence(withTiming(1, { duration: 160 }), withTiming(-1, { duration: 160 })), 8, true);
    }, delayMs);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, month]);

  const bellStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value * 18}deg` }] }));
  if (!visible || !uid) return null;

  const dismiss = (go: boolean) => {
    saveBellMonth(uid, month);
    setVisible(false);
    if (go) router.navigate('/defis');
  };

  return (
    <Animated.View entering={FadeInUp} exiting={FadeOutUp} style={[styles.wrap, { top }]}>
      <Pressable accessibilityRole="button" onPress={() => dismiss(true)} style={styles.inner}>
        <Animated.Text style={[styles.bell, bellStyle]}>🔔</Animated.Text>
        <Text style={styles.text}>TES NOUVEAUX DÉFIS SONT DISPONIBLES !</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={() => dismiss(false)} hitSlop={10}>
        <Text style={styles.close}>✕</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.goldLight,
    borderRadius: radius.lg,
    padding: 12,
    zIndex: 11,
  },
  inner: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  bell: { fontSize: 30, marginRight: 10 },
  text: { flex: 1, fontSize: 15, fontWeight: '900', color: colors.text },
  close: { fontSize: 16, color: colors.textMuted, paddingHorizontal: 6 },
});
