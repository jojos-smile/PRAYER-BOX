import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Subject } from '../domain/bowl';
import { categoryLabel, familyOf } from '../domain/categories';
import { colors, radius } from '../theme';

export interface RowAction {
  label: string;
  onPress: (s: Subject) => void;
  tone?: 'gold' | 'danger' | 'muted';
}

/** Liste de sujets (bibliothèque, exaucés, corbeille) avec des actions par ligne. */
export function SubjectList({ items, actions, extra, empty }: { items: Subject[]; actions: RowAction[]; extra?: (s: Subject) => string | undefined; empty: string }) {
  if (items.length === 0) return <Text style={styles.empty}>{empty}</Text>;
  return (
    <View>
      {items.map((s) => (
        <View key={s.id} style={styles.row}>
          <Text style={styles.cat}>
            {familyOf(s.categoryId)?.icon ?? '✍️'} {categoryLabel(s.categoryId)}
          </Text>
          <Text style={styles.text}>{s.text}</Text>
          {extra?.(s) && <Text style={styles.extra}>{extra(s)}</Text>}
          <View style={styles.actions}>
            {actions.map((a) => (
              <Pressable key={a.label} accessibilityRole="button" onPress={() => a.onPress(s)} style={styles.action} hitSlop={6}>
                <Text style={[styles.actionText, a.tone === 'danger' && { color: colors.danger }, a.tone === 'gold' && { color: colors.gold }]}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 15, color: colors.textMuted, textAlign: 'center', marginTop: 30, lineHeight: 22 },
  row: { backgroundColor: '#FFFDF7', borderRadius: radius.md, borderWidth: 1, borderColor: colors.beige, padding: 14, marginBottom: 10 },
  cat: { fontSize: 13, fontWeight: '700', color: colors.sageDark },
  text: { fontSize: 16, lineHeight: 23, color: colors.text, marginTop: 4 },
  extra: { fontSize: 13, lineHeight: 19, color: colors.textMuted, marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  action: { marginRight: 18, paddingVertical: 4 },
  actionText: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
});
