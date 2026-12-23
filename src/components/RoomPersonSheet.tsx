import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';
import { Button } from './Button';

const REASONS = ['Propos blessants ou haineux', 'Contenu sexuel ou choquant', 'Demande d’argent ou publicité', 'Informations privées divulguées', 'Autre problème'];

/** Signaler, bloquer ou retirer une personne du salon. */
export function RoomPersonSheet({ name, quote, canKick, bottom, onReport, onBlock, onKick, onClose }: {
  name: string;
  /** Message ou sujet concerné, s'il y en a un. */
  quote?: string;
  canKick: boolean;
  bottom: number;
  onReport: (reason: string) => void;
  onBlock: () => void;
  onKick: () => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<'menu' | 'report' | 'block' | 'kick'>('menu');
  return (
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer" style={{ flex: 1 }} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: bottom + 16 }]}>
        <Text style={styles.title}>{step === 'report' ? 'Pourquoi signales-tu ?' : name}</Text>
        {quote && <Text style={styles.quote}>« {quote} »</Text>}
        {step === 'menu' && (
          <>
            <Item label={quote ? 'Signaler ce contenu' : `Signaler ${name}`} onPress={() => setStep('report')} />
            <Item label={`Bloquer ${name}`} onPress={() => setStep('block')} />
            {canKick && <Item label={`Retirer ${name} du salon`} onPress={() => setStep('kick')} />}
          </>
        )}
        {step === 'report' && REASONS.map((r) => <Item key={r} label={r} onPress={() => onReport(r)} />)}
        {step === 'block' && (
          <>
            <Text style={styles.text}>Tu ne verras plus ses messages, et cette personne ne pourra plus entrer dans un salon où tu te trouves. Tu peux la débloquer dans l’onglet Invitation.</Text>
            <Button label="Bloquer" onPress={onBlock} style={{ backgroundColor: colors.danger }} />
          </>
        )}
        {step === 'kick' && (
          <>
            <Text style={styles.text}>Ses sujets non priés seront retirés, et cette personne ne pourra pas revenir dans ce salon.</Text>
            <Button label="Retirer du salon" onPress={onKick} style={{ backgroundColor: colors.danger }} />
          </>
        )}
        <Button label="Annuler" variant="ghost" onPress={onClose} style={{ marginTop: 10 }} />
      </View>
    </View>
  );
}

function Item({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.item}>
      <Text style={styles.itemText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)', zIndex: 30 },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 8 },
  quote: { fontSize: 14, fontStyle: 'italic', color: colors.textMuted, marginBottom: 8 },
  text: { fontSize: 14, lineHeight: 20, color: colors.textMuted, marginBottom: 12 },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.beige },
  itemText: { fontSize: 16, color: colors.text },
});
