import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { AvatarConfig } from '../domain/avatar';
import { ROOM_MAX_MEMBERS } from '../domain/room';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';
import { Avatar } from './Avatar';

const FRIENDS: AvatarConfig[] = [
  { sex: 'femme', skin: 'noire', hair: 'tresses', hairColor: 'noir', beard: 'aucune' },
  { sex: 'homme', skin: 'claire', hair: 'raie', hairColor: 'chatain', beard: 'courte' },
  { sex: 'femme', skin: 'metisse', hair: 'boucle', hairColor: 'brun', beard: 'aucune' },
  { sex: 'homme', skin: 'noire', hair: 'degrade', hairColor: 'noir', beard: 'bouc' },
  { sex: 'femme', skin: 'claire', hair: 'long', hairColor: 'blond', beard: 'aucune' },
  { sex: 'homme', skin: 'metisse', hair: 'afro', hairColor: 'noir', beard: 'aucune' },
];

/** Bandeau vivant : ton avatar au centre et 6 amis qui font la vague. */
export function InviteHero() {
  const { profile } = useAppState();
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1, false);
  }, [t]);
  if (!profile) return null;
  const all = [...FRIENDS.slice(0, 3), profile.avatar, ...FRIENDS.slice(3)];
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.row}>
      {all.map((a, i) => (
        <Friend key={i} t={t} index={i} config={a} me={i === 3} />
      ))}
    </View>
  );
}

function Friend({ t, index, config, me }: { t: SharedValue<number>; index: number; config: AvatarConfig; me: boolean }) {
  const style = useAnimatedStyle(() => {
    const p = (t.value * ROOM_MAX_MEMBERS - index + ROOM_MAX_MEMBERS) % ROOM_MAX_MEMBERS;
    const k = p < 2 ? Math.sin((p / 2) * Math.PI) : 0;
    return { transform: [{ translateY: -14 * k }, { rotate: `${k * (index % 2 ? 8 : -8)}deg` }] };
  });
  const size = me ? 54 : 40;
  return (
    <Animated.View style={[styles.friend, { width: size, height: size, borderRadius: size / 2 }, me && styles.me, style]}>
      <Avatar config={config} size={size - 8} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', height: 74, marginBottom: 12 },
  friend: { backgroundColor: colors.beige, borderWidth: 2, borderColor: colors.beigeDark, alignItems: 'center', justifyContent: 'center', marginHorizontal: 2 },
  me: { borderColor: colors.gold, borderWidth: 3 },
});
