import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../theme';

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.beige, marginRight: 8, marginBottom: 8 },
  selected: { backgroundColor: colors.sage },
  text: { color: colors.text, fontSize: 14 },
  textSelected: { color: colors.white, fontWeight: '700' },
});
