import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, radius } from '../theme';

type Variant = 'gold' | 'sage' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'gold',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'gold' && styles.gold,
        variant === 'sage' && styles.sage,
        variant === 'ghost' && styles.ghost,
        disabled && styles.disabled,
        pressed && !disabled && { transform: [{ scale: 0.97 }] },
        style,
      ]}
    >
      <Text style={[styles.label, variant === 'ghost' && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: radius.pill, alignItems: 'center' },
  gold: { backgroundColor: colors.gold },
  sage: { backgroundColor: colors.sage },
  ghost: { backgroundColor: colors.beige },
  disabled: { opacity: 0.4 },
  label: { color: colors.white, fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
});
