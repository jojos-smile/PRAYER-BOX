import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { sheetOf } from '../avatar3d/miniatures';
import type { Sex } from '../domain/avatar';
import { colors, radius } from '../theme';

const SIZE = 74;

/** Choix en images : une vignette par option, dans l'ordre de la planche. */
export function Thumbs<T extends string>({ sex, sheet, options, selected, onSelect }: {
  sex: Sex; sheet: string; options: { id: T; label: string }[]; selected: T | null; onSelect: (id: T) => void;
}) {
  const source = sheetOf(sex, sheet);
  return (
    <View style={styles.grid}>
      {options.map((o, i) => {
        const on = o.id === selected;
        return (
          <Pressable key={o.id} accessibilityRole="button" accessibilityLabel={o.label} accessibilityState={{ selected: on }} onPress={() => onSelect(o.id)} style={styles.item}>
            <View style={[styles.frame, on && styles.frameOn]}>
              <View style={styles.window}>
                {source && <Image source={source} resizeMode="stretch" fadeDuration={0} style={{ width: SIZE * options.length, height: SIZE, marginLeft: -SIZE * i }} />}
              </View>
            </View>
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={2}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6, marginHorizontal: -3 },
  item: { width: SIZE + 6, alignItems: 'center', marginRight: 3, marginBottom: 8 },
  frame: { borderRadius: radius.sm + 3, borderWidth: 3, borderColor: 'transparent' },
  frameOn: { borderColor: colors.gold },
  window: { width: SIZE, height: SIZE, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.beige },
  label: { fontSize: 11, lineHeight: 14, color: colors.textMuted, textAlign: 'center', marginTop: 3, marginHorizontal: -2 },
  labelOn: { color: colors.text, fontWeight: '700' },
});
