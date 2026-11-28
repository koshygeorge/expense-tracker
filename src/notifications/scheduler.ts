/** Reminders are local-only and PII-free ("A payment is coming up soon"). Never include amounts or names. */
import * as Notifications from 'expo-notifications';
import { SAFE_TEXT, REMINDER_OFFSETS } from '../domain/alerts';
import type { Commitment } from '../domain/types';

const CHANNEL = 'reminders';

export async function initNotifications(): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Payment reminders',
    importance: Notifications.AndroidImportance.HIGH,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Re-schedules everything: 3 days before, on the due day, and 1 day after (overdue). */
export async function scheduleReminders(commitments: Commitment[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = new Date();
  for (const c of commitments) {
    if (!c.mandatory) continue;
    for (const offset of REMINDER_OFFSETS) {
      const day = c.dueDay + offset;
      const when = new Date(now.getFullYear(), now.getMonth(), day, 9, 0, 0);
      if (when.getTime() <= now.getTime()) when.setMonth(when.getMonth() + 1);
      await Notifications.scheduleNotificationAsync({
        content: { title: 'MoneyPulse', body: offset > 0 ? SAFE_TEXT.MISSED_COMMITMENT : SAFE_TEXT.UPCOMING_COMMITMENT },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
      });
    }
  }
}

export async function notifyLowBalance(): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: { title: 'MoneyPulse', body: SAFE_TEXT.LOW_BALANCE },
    trigger: null,
  });
}
