import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Settings } from '../domain/settings';

/** Notifications locales uniquement : aucun serveur, aucun jeton envoyé. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const CHANNEL = 'rappels';

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Rappels Prière Box',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Reprogramme les rappels selon les réglages : rappel quotidien de prière
 * à l'heure choisie, et rappel des nouveaux défis le 1er du mois à 9 h.
 * Renvoie false si l'utilisateur a refusé les notifications.
 */
export async function applyNotificationSettings(s: Settings): Promise<boolean> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!s.reminderOn && !s.monthlyNotifOn) return true;
    if (!(await ensurePermission())) return false;
    if (s.reminderOn) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Prière Box', body: 'Un moment avec Dieu ? Ton bol de prière t’attend.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: s.reminderHour, minute: 0, channelId: CHANNEL },
      });
    }
    if (s.monthlyNotifOn) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Prière Box', body: 'Un nouveau mois commence : la roue des défis t’attend !' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day: 1, hour: 9, minute: 0, channelId: CHANNEL },
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** Au démarrage : reprogramme sans jamais afficher de demande d'autorisation. */
export async function syncNotifications(s: Settings | null): Promise<void> {
  try {
    if (!s) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      return;
    }
    const perm = await Notifications.getPermissionsAsync();
    if (perm.granted) await applyNotificationSettings(s);
  } catch {
    // Les rappels sont facultatifs : une erreur ne doit jamais bloquer l'application.
  }
}
