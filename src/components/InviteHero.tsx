import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { FRIENDS_SHEET } from '../avatar3d/miniatures';
import { AvatarConfig } from '../domain/avatar';
import { ROOM_MAX_MEMBERS } from '../domain/room';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';
import { Avatar } from './Avatar';

/** Six adultes rendus avec le même moteur 3D que l'avatar (planche « amis », voir `scripts/avatar3d/miniatures.mjs`). */
const FRIENDS = 6;
const ME = 3;

/** Bandeau vivant : ton avatar au centre et 6 amis qui font la vague. */
export function InviteHero() {
  const { profile } = useAppState();
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1, false);
  }, [t]);
  if (!profile) return null;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.row}>
      {Array.from({ length: FRIENDS + 1 }, (_, i) => (
        <Friend key={i} t={t} index={i} me={i === ME ? profile.avatar : undefined} />
      ))}
    </View>
  );
}

function Friend({ t, index, me }: { t: SharedValue<number>; index: number; me?: AvatarConfig }) {
  const style = useAnimatedStyle(() => {
    const p = (t.value * ROOM_MAX_MEMBERS - index + ROOM_MAX_MEMBERS) % ROOM_MAX_MEMBERS;
    const k = p < 2 ? Math.sin((p / 2) * Math.PI) : 0;
    return { transform: [{ translateY: -14 * k }, { rotate: `${k * (index % 2 ? 8 : -8)}deg` }] };
  });
  const size = me ? 54 : 42, inner = size - (me ? 8 : 4);
  return (
    <Animated.View style={[styles.friend, { width: size, height: size, borderRadius: size / 2 }, me && styles.me, style]}>
      {me ? (
        <Avatar config={me} size={inner} />
      ) : (
        <View style={{ width: inner, height: inner, borderRadius: inner / 2, overflow: 'hidden' }}>
          <Image source={FRIENDS_SHEET} resizeMode="stretch" fadeDuration={0} style={{ width: inner * FRIENDS, height: inner, marginLeft: -inner * (index > ME ? index - 1 : index) }} />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', height: 74, marginBottom: 12 },
  friend: { backgroundColor: colors.beige, borderWidth: 2, borderColor: colors.beigeDark, alignItems: 'center', justifyContent: 'center', marginHorizontal: 2 },
  me: { borderColor: colors.gold, borderWidth: 3 },
});
