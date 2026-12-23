import { Modal, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';
import { Button } from './Button';

/** Question avec deux réponses ; toucher à côté ne ferme rien. */
export function ConfirmDialog({ visible, title, body, confirm, cancel, onConfirm, onCancel }: {
  visible: boolean; title: string; body: string; confirm: string; cancel: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.back}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <Text style={styles.body}>{body}</Text>
          <Button label={cancel} onPress={onCancel} />
          <Button label={confirm} variant="ghost" onPress={onConfirm} style={{ marginTop: 10 }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { width: '100%', maxWidth: 400, backgroundColor: colors.white, borderRadius: radius.lg, padding: 22 },
  title: { fontSize: 19, fontWeight: '800', color: colors.text, marginBottom: 8 },
  body: { fontSize: 15, lineHeight: 21, color: colors.textMuted, marginBottom: 18 },
});
