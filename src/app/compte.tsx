import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { StarryBackground } from '../components/StarryBackground';
import { authErrorMessage, isValidEmail, passwordProblem } from '../domain/account';
import { supabase } from '../lib/supabase';
import { colors, radius } from '../theme';

type Mode = 'inscription' | 'connexion';

/** Création de compte (obligatoire) ou connexion. */
export default function Compte() {
  const [mode, setMode] = useState<Mode>('inscription');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const pwProblem = mode === 'inscription' ? passwordProblem(password) : password.length === 0 ? 'Mot de passe requis.' : null;
  const canSubmit = isValidEmail(email) && !pwProblem && (mode === 'connexion' || consent) && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    const cleanEmail = email.trim().toLowerCase();
    try {
      if (mode === 'inscription') {
        const { data, error: e } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { privacy_accepted_at: new Date().toISOString() } },
        });
        if (e) throw e;
        if (!data.session) {
          setInfo(`Un e-mail de confirmation a été envoyé à ${cleanEmail}. Ouvre le lien, puis reviens te connecter ici.`);
          setMode('connexion');
          return;
        }
      } else {
        const { error: e } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (e) throw e;
      }
      router.replace('/');
    } catch (e) {
      setError(authErrorMessage((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!isValidEmail(email)) return setError("Écris d'abord ton adresse e-mail ci-dessus.");
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    setBusy(false);
    if (e) setError(authErrorMessage(e.message));
    else setInfo('Si un compte existe pour cette adresse, un e-mail pour choisir un nouveau mot de passe vient d’être envoyé.');
  };

  return (
    <View style={styles.root}>
      <StarryBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{mode === 'inscription' ? 'Crée ton compte' : 'Connexion'}</Text>
            <Text style={styles.subtitle}>
              Ton compte protège tes sujets de prière et les retrouve sur tous tes appareils. Personne d'autre ne peut les lire.
            </Text>

            <View style={styles.switch}>
              {(['inscription', 'connexion'] as Mode[]).map((m) => (
                <Pressable
                  key={m}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === m }}
                  onPress={() => {
                    setMode(m);
                    setError(null);
                  }}
                  style={[styles.switchItem, mode === m && styles.switchActive]}
                >
                  <Text style={[styles.switchText, mode === m && styles.switchTextActive]}>{m === 'inscription' ? 'Nouveau compte' : "J'ai déjà un compte"}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Adresse e-mail</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="toi@exemple.fr"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
            />

            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={mode === 'inscription' ? '8 caractères minimum, avec un chiffre' : 'Ton mot de passe'}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'inscription' ? 'new-password' : 'current-password'}
              textContentType={mode === 'inscription' ? 'newPassword' : 'password'}
              onSubmitEditing={submit}
            />
            {mode === 'inscription' && password.length > 0 && pwProblem && <Text style={styles.hint}>{pwProblem}</Text>}

            {mode === 'inscription' && (
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }} onPress={() => setConsent(!consent)} style={styles.consent}>
                <View style={[styles.box, consent && styles.boxChecked]}>{consent && <Text style={styles.check}>✓</Text>}</View>
                <Text style={styles.consentText}>
                  J'accepte que Prière Box conserve mes données (profil, sujets de prière, progression) de façon chiffrée, uniquement pour faire fonctionner
                  l'application. Je peux les exporter ou supprimer mon compte à tout moment.
                </Text>
              </Pressable>
            )}

            {error && <Text style={styles.error}>{error}</Text>}
            {info && <Text style={styles.info}>{info}</Text>}

            <Button label={busy ? 'Un instant…' : mode === 'inscription' ? 'Créer mon compte' : 'Me connecter'} onPress={submit} disabled={!canSubmit} style={{ marginTop: 20 }} />
            {mode === 'connexion' && (
              <Pressable accessibilityRole="button" onPress={forgot} style={styles.forgot}>
                <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
              </Pressable>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 24, paddingTop: 40 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center', marginTop: 8, marginBottom: 20 },
  switch: { flexDirection: 'row', backgroundColor: colors.beige, borderRadius: radius.pill, padding: 4, marginBottom: 12 },
  switchItem: { flex: 1, paddingVertical: 10, borderRadius: radius.pill, alignItems: 'center' },
  switchActive: { backgroundColor: colors.white },
  switchText: { fontSize: 14, color: colors.textMuted, fontWeight: '600' },
  switchTextActive: { color: colors.text },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 14, marginBottom: 8 },
  input: { backgroundColor: colors.beige, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17, color: colors.text },
  hint: { fontSize: 13, color: colors.textMuted, marginTop: 6 },
  consent: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 18 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: colors.sage, marginRight: 10, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  boxChecked: { backgroundColor: colors.sage },
  check: { color: colors.white, fontWeight: '800' },
  consentText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.text },
  error: { marginTop: 14, color: colors.danger, fontSize: 14 },
  info: { marginTop: 14, color: colors.sageDark, fontSize: 14, lineHeight: 20 },
  forgot: { alignSelf: 'center', padding: 12, marginTop: 6 },
  forgotText: { color: colors.textMuted, fontSize: 14, textDecorationLine: 'underline' },
});
