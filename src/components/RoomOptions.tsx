import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ROOM_DURATIONS, ROOM_MODES, RoomMode } from '../domain/room';
import { CONTAINER_COLORS, ContainerColor, ContainerId, CONTAINERS } from '../domain/settings';
import { colors, radius } from '../theme';
import { Chip } from './Chip';
import { RoomModeIcon } from './RoomIcons';

/** Choix du tirage et de la durée de chaque prière. */
export function RoomRules({ mode, seconds, onChange }: { mode: RoomMode; seconds: number; onChange: (p: { mode?: RoomMode; seconds?: number }) => void }) {
  return (
    <>
      <Text style={styles.sub}>Tirage au sort</Text>
      {ROOM_MODES.map((m) => {
        const on = mode === m.id;
        return (
          <Pressable key={m.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange({ mode: m.id })} style={[styles.mode, on && styles.modeOn]}>
            <RoomModeIcon mode={m.id} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.modeLabel}>
                {on ? '✓ ' : ''}
                {m.label}
              </Text>
              <Text style={styles.modeHint}>{m.hint}</Text>
            </View>
          </Pressable>
        );
      })}
      <Text style={styles.sub}>Durée de chaque prière</Text>
      <View style={styles.chips}>
        {ROOM_DURATIONS.map((d) => (
          <Chip key={d.seconds} label={d.label} selected={seconds === d.seconds} onPress={() => onChange({ seconds: d.seconds })} />
        ))}
      </View>
    </>
  );
}

/** Forme et couleur du bol du salon. */
export function RoomBowlLook({ container, color, onChange }: { container: ContainerId; color: ContainerColor; onChange: (p: { container?: ContainerId; color?: ContainerColor }) => void }) {
  return (
    <>
      <Text style={styles.sub}>Forme du bol</Text>
      <View style={styles.chips}>
        {CONTAINERS.map((c) => (
          <Chip key={c.id} label={c.label} selected={container === c.id} onPress={() => onChange({ container: c.id })} />
        ))}
      </View>
      <Text style={styles.sub}>Couleur</Text>
      <View style={styles.chips}>
        {CONTAINER_COLORS.map((c) => {
          const on = color === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={c.label}
              accessibilityState={{ selected: on }}
              onPress={() => onChange({ color: c.id })}
              hitSlop={4}
              style={[styles.swatch, { backgroundColor: c.fill, borderColor: on ? colors.gold : c.edge, borderWidth: on ? 3 : 1.5 }]}
            />
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  sub: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 12, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  mode: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.beigeDark, borderRadius: radius.md, padding: 12, marginBottom: 8, backgroundColor: colors.white },
  modeOn: { borderColor: colors.gold, backgroundColor: '#FFFBEF' },
  modeLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  modeHint: { fontSize: 13, lineHeight: 18, color: colors.textMuted, marginTop: 2 },
  swatch: { width: 36, height: 36, borderRadius: 18, marginRight: 10, marginBottom: 8 },
});
