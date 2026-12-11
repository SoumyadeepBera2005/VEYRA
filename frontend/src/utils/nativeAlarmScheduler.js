import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const CHANNEL_ID = 'veyra-medicine-alarms-v2';
const ALARM_SOUND = 'alarm_ringtone.wav';
let channelReady = false;

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

async function ensureChannelAndPermission() {
  if (!isNativeApp()) return false;

  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') {
    const req = await LocalNotifications.requestPermissions();
    if (req.display !== 'granted') return false;
  }

  if (!channelReady && Capacitor.getPlatform() === 'android') {
    try {
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'Medicine Alarm Ringtone',
        description: 'Loud alarm ringtone for scheduled medicines even when screen is off',
        importance: 5,
        visibility: 1,
        vibration: true,
        sound: ALARM_SOUND,
      });
      channelReady = true;
    } catch {
      // ignore if channel already exists
    }
  }

  return true;
}

function hashOccurrenceId(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2000000000 || 1;
}

export async function requestNativeNotificationPermission() {
  return ensureChannelAndPermission();
}

export async function syncNativeAlarms(scheduleItems = []) {
  if (!isNativeApp()) return;
  const ok = await ensureChannelAndPermission();
  if (!ok) return;

  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications?.length) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    const now = Date.now();
    const upcoming = scheduleItems
      .filter((item) => item.status !== 'TAKEN' && item.status !== 'SKIPPED')
      .map((item) => ({
        item,
        atMs: new Date(item.scheduled_at).getTime(),
      }))
      .filter(({ atMs }) => !Number.isNaN(atMs) && atMs >= now - 60000)
      .map(({ item, atMs }) => ({
        item,
        triggerAt: atMs <= now + 500 ? now + 500 : atMs,
      }));

    if (upcoming.length === 0) return;

    await LocalNotifications.schedule({
      notifications: upcoming.map(({ item, triggerAt }) => ({
        id: hashOccurrenceId(item.occurrence_key),
        title: `Medicine Alarm: ${item.medicine_name}`,
        body: `${item.dosage}${item.instructions ? ` (${item.instructions})` : ''} — Scheduled for ${item.reminder_time}`,
        channelId: CHANNEL_ID,
        sound: ALARM_SOUND,
        schedule: {
          at: new Date(triggerAt),
          allowWhileIdle: true,
        },
        extra: {
          occurrence_key: item.occurrence_key,
        },
      })),
    });
  } catch {
    // ignore scheduling errors
  }
}

export async function triggerNativeTestNotification() {
  if (!isNativeApp()) return false;
  const ok = await ensureChannelAndPermission();
  if (!ok) return false;

  await LocalNotifications.schedule({
    notifications: [
      {
        id: 999999,
        title: 'VEYRA Test Alarm',
        body: 'Your medicine alarm ringtone is working!',
        channelId: CHANNEL_ID,
        sound: ALARM_SOUND,
        schedule: {
          at: new Date(Date.now() + 1500),
          allowWhileIdle: true,
        },
      },
    ],
  });
  return true;
}

export function registerNativeAlarmListeners(onAlarmTriggered) {
  if (!isNativeApp()) return () => {};

  const handles = [];
  LocalNotifications.addListener('localNotificationReceived', () => {
    onAlarmTriggered?.();
  }).then((h) => handles.push(h));

  LocalNotifications.addListener('localNotificationActionPerformed', () => {
    onAlarmTriggered?.();
  }).then((h) => handles.push(h));

  return () => {
    handles.forEach((h) => h.remove().catch(() => {}));
  };
}
