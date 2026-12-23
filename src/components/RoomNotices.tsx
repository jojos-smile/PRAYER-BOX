import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { colors, radius } from '../theme';
import { Button } from './Button';

/** « Marie a quitté le salon », en grand au milieu de l'écran. */
export function DepartureNotice({ name }: { name: string }) {
  return (
    <View pointerEvents="none" style={styles.fill}>
      <Animated.View entering={ZoomIn.springify().damping(12)} exiting={ZoomOut} style={styles.departure}>
        <Text style={{ fontSize: 44 }}>👋</Text>
        <Text accessibilityRole="alert" style={styles.departureText}>
          {name} a quitté le salon
        </Text>
      </Animated.View>
    </View>
  );
}

/** L'hôte est parti : compte à rebours avant la fermeture. */
export function ClosingNotice({ seconds, onLeave }: { seconds: number; onLeave: () => void }) {
  const beat = useSharedValue(0);
  useEffect(() => {
    beat.value = withRepeat(withTiming(1, { duration: 500 }), -1, true);
  }, [beat]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + beat.value * 0.08 }] }));
  return (
    <Animated.View entering={FadeIn} style={[styles.fill, styles.dim]}>
      <View style={styles.card}>
        <Text accessibilityRole="alert" style={styles.title}>
          L’hôte a quitté le salon, veuillez sortir SVP
        </Text>
        <Animated.Text style={[styles.count, style]}>{seconds}</Animated.Text>
        <Text style={styles.text}>Le salon se ferme dans {seconds} seconde{seconds > 1 ? 's' : ''}.</Text>
        <Button label="Sortir du salon" onPress={onLeave} style={styles.wide} />
      </View>
    </Animated.View>
  );
}

/** Avertissement pour propos inappropriés. */
export function WarningNotice({ count, max, onClose }: { count: number; max: number; onClose: () => void }) {
  return (
    <Animated.View entering={FadeIn} style={[styles.fill, styles.dim]}>
      <View style={[styles.card, { borderColor: colors.danger }]}>
        <Text style={{ fontSize: 44 }}>⚠️</Text>
        <Text accessibilityRole="alert" style={styles.title}>
          Avertissement {count} sur {max}
        </Text>
        <Text style={styles.text}>
          Ton message contient des propos inappropriés. Il n’a pas été envoyé.{' '}
          {count < max ? 'Garde des paroles qui édifient.' : 'À la prochaine fois, tu seras éjecté du salon et exclu pour un temps.'}
        </Text>
        <Button label="J’ai compris" onPress={onClose} style={styles.wide} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', zIndex: 40, padding: 20 },
  dim: { backgroundColor: 'rgba(0,0,0,0.55)' },
  departure: { backgroundColor: 'rgba(43,43,43,0.92)', borderRadius: radius.lg, paddingVertical: 24, paddingHorizontal: 28, alignItems: 'center' },
  departureText: { color: colors.white, fontSize: 30, lineHeight: 38, fontWeight: '900', textAlign: 'center' },
  card: { alignSelf: 'stretch', backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 3, borderColor: colors.gold, padding: 24, alignItems: 'center' },
  title: { fontSize: 24, lineHeight: 31, fontWeight: '900', color: colors.text, textAlign: 'center' },
  count: { fontSize: 64, fontWeight: '900', color: colors.danger, marginVertical: 8, fontVariant: ['tabular-nums'] },
  text: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  wide: { alignSelf: 'stretch', marginTop: 18 },
});
