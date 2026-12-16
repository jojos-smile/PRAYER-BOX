export const MIN_PASSWORD_LENGTH = 8;

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/** Au moins 8 caractères, dont une lettre et un chiffre. */
export function passwordProblem(pw: string): string | null {
  if (pw.length < MIN_PASSWORD_LENGTH) return `Au moins ${MIN_PASSWORD_LENGTH} caractères.`;
  if (!/[A-Za-zÀ-ÿ]/.test(pw) || !/\d/.test(pw)) return 'Au moins une lettre et un chiffre.';
  return null;
}

/** Traduit les erreurs d'authentification courantes en messages clairs. */
export function authErrorMessage(message: string | undefined): string {
  const m = (message ?? '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-mail ou mot de passe incorrect.';
  if (m.includes('email not confirmed')) return "Ton adresse e-mail n'est pas encore confirmée. Ouvre le lien reçu par e-mail.";
  if (m.includes('already registered') || m.includes('already been registered')) return 'Un compte existe déjà avec cet e-mail. Connecte-toi.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Trop de tentatives. Réessaie dans quelques minutes.';
  if (m.includes('network') || m.includes('fetch')) return 'Pas de connexion internet. Vérifie ton réseau et réessaie.';
  if (m.includes('weak') || m.includes('password')) return 'Mot de passe trop faible : au moins 8 caractères, une lettre et un chiffre.';
  return 'Une erreur est survenue. Réessaie.';
}
