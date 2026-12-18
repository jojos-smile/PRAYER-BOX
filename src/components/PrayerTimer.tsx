import Svg, { Circle } from 'react-native-svg';
import { StyleSheet, Text, View } from 'react-native';
import { formatClock, PRAYER_SECONDS } from '../domain/bowl';
import { colors } from '../theme';

/** Chronomètre circulaire : l'anneau doré se vide de la durée choisie à 00:00. */
export function PrayerTimer({ secondsLeft, totalSeconds = PRAYER_SECONDS, size = 220 }: { secondsLeft: number; totalSeconds?: number; size?: number }) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, secondsLeft / totalSeconds));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.beige} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.gold}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - ratio)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={styles.clock} accessibilityRole="timer" accessibilityLabel={`Temps restant ${formatClock(secondsLeft)}`}>
        {formatClock(secondsLeft)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { fontSize: 44, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
});
