import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';
import { Avatar } from './Avatar';
import { FlameIcon } from './TabIcons';

/** Avatar toujours visible en bas à gauche : points, niveau, accès au menu personnel. */
export function AvatarBadge({ bottom, flames = 0 }: { bottom: number; flames?: number }) {
  const { profile, points, level } = useAppState();
  if (!profile) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Menu personnel. ${points} points, niveau ${level.level.number}`}
      onPress={() => router.push('/menu')}
      style={[styles.wrap, { bottom }]}
    >
      <View style={styles.avatar}>
        <Avatar config={profile.avatar} size={50} />
      </View>
      <View style={styles.info}>
        <Text style={styles.points}>{points} pts</Text>
        <View style={styles.flames}>
          <FlameIcon size={12} />
          <Text style={styles.flameText}>{flames}</Text>
          <Text style={styles.level}> · Niv. {level.level.number}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 32,
    paddingRight: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.goldLight },
  info: { marginLeft: 8 },
  points: { fontSize: 14, fontWeight: '800', color: colors.text },
  flames: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  flameText: { fontSize: 12, color: colors.textMuted, marginLeft: 2 },
  level: { fontSize: 12, color: colors.textMuted },
});
