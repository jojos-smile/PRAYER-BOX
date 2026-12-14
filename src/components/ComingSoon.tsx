import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { StarryBackground } from './StarryBackground';

/** Écran d'onglet dont le module n'est pas encore livré. */
export function ComingSoon({ title, module, text }: { title: string; module: number; text: string }) {
  return (
    <View style={styles.root}>
      <StarryBackground />
      <SafeAreaView style={styles.safe}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.card}>
          <Text style={styles.badge}>Module {module} · en préparation</Text>
          <Text style={styles.text}>{text}</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  safe: { flex: 1, padding: 24, paddingTop: 96 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 20 },
  card: { backgroundColor: colors.beige, borderRadius: radius.lg, padding: 20 },
  badge: { fontSize: 13, fontWeight: '700', color: colors.sageDark, marginBottom: 8 },
  text: { fontSize: 16, lineHeight: 23, color: colors.text },
});
