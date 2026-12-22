import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';
import { Avatar } from './Avatar';
import { FlameIcon } from './TabIcons';

/** Largeur réservée à gauche de la barre d'onglets. */
export const AVATAR_BADGE_WIDTH = 84;

/** Avatar toujours visible en bas à gauche : points, niveau, accès au menu personnel. */
export function AvatarBadge({ bottom }: { bottom: number }) {
  const { profile, points, level, flames } = useAppState();
  if (!profile) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Menu personnel. ${points} points, niveau ${level.level.number}`}
      onPress={() => router.push('/menu')}
      style={[styles.wrap, { bottom }]}
    >
      <View style={styles.avatar}>
        <Avatar config={profile.avatar} size={40} />
      </View>
      <View style={styles.row}>
        <Text style={styles.points}>{points} pts</Text>
        <FlameIcon size={11} />
        <Text style={styles.small}>{flames}</Text>
      </View>
      <Text style={styles.small}>Niv. {level.level.number}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Colonne étroite : les quatre onglets gardent leur nom entier à droite.
  wrap: {
    position: 'absolute',
    left: 6,
    width: AVATAR_BADGE_WIDTH,
    alignItems: 'center',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.beige,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.goldLight,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 1 },
  points: { fontSize: 11, fontWeight: '800', color: colors.text, marginRight: 3 },
  small: { fontSize: 10, color: colors.textMuted, marginLeft: 1 },
});
