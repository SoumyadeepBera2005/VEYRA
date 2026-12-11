import { useEffect, useRef, useState, useCallback } from 'react';
import api from '../services/api';
import { unlockAudio, startAlarmLoop, stopAlarmLoop } from '../utils/alarmSound';
import { syncNativeAlarms, registerNativeAlarmListeners } from '../utils/nativeAlarmScheduler';

const GRACE_MS = 60 * 60 * 1000;

export async function showSafeNotification(title, options = {}) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return;
  }

  // Android Chrome requires ServiceWorkerRegistration.showNotification()
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          icon: '/app-icon.jpg',
          badge: '/app-icon.jpg',
          vibrate: [300, 150, 300],
          requireInteraction: true,
          ...options,
        });
        return;
      }
    } catch {
      // fall through to window.Notification
    }
  }

  try {
    new Notification(title, options);
  } catch {
    // Ignore on mobile browsers that disallow window.Notification constructor
  }
}

export function useReminderNotifier(enabled) {
  const notifiedRef = useRef(new Set());
  const scheduleRef = useRef([]);
  const [dueBanner, setDueBanner] = useState(null);
  const [snoozedUntil, setSnoozedUntil] = useState({});
  const [dismissedKeys, setDismissedKeys] = useState({});

  // Unlock mobile & desktop audio on any touch, click, or key press
  useEffect(() => {
    const onInteract = () => unlockAudio();
    window.addEventListener('touchstart', onInteract, { passive: true });
    window.addEventListener('touchend', onInteract, { passive: true });
    window.addEventListener('pointerdown', onInteract, { passive: true });
    window.addEventListener('click', onInteract, { passive: true });
    window.addEventListener('keydown', onInteract, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onInteract);
      window.removeEventListener('touchend', onInteract);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('click', onInteract);
      window.removeEventListener('keydown', onInteract);
    };
  }, []);

  const evaluateDue = useCallback(() => {
    if (!enabled) {
      stopAlarmLoop();
      setDueBanner(null);
      return;
    }

    const now = Date.now();
    const schedule = scheduleRef.current;

    const dueDose = schedule.find((item) => {
      if (item.status === 'TAKEN' || item.status === 'SKIPPED') return false;
      const scheduledMs = new Date(item.scheduled_at).getTime();
      if (Number.isNaN(scheduledMs)) return false;

      const isWithinDueWindow = now >= scheduledMs && now <= scheduledMs + GRACE_MS;
      if (item.status !== 'DUE' && !isWithinDueWindow) return false;

      if (dismissedKeys[item.occurrence_key]) return false;
      const snoozeTs = snoozedUntil[item.occurrence_key];
      if (snoozeTs && now < snoozeTs) return false;
      return true;
    });

    if (dueDose) {
      setDueBanner(dueDose);
      startAlarmLoop();

      if (!notifiedRef.current.has(dueDose.occurrence_key)) {
        notifiedRef.current.add(dueDose.occurrence_key);
        showSafeNotification(`Medicine Reminder: ${dueDose.medicine_name}`, {
          body: `${dueDose.dosage}${dueDose.instructions ? ` (${dueDose.instructions})` : ''} — Scheduled for ${dueDose.reminder_time}`,
          tag: dueDose.occurrence_key,
        });
      }
    } else {
      stopAlarmLoop();
      setDueBanner(null);
    }
  }, [enabled, snoozedUntil, dismissedKeys]);

  const fetchSchedule = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await api.get('/dashboard');
      const items = res.data?.today_schedule || [];
      scheduleRef.current = items;
      syncNativeAlarms(items);
      evaluateDue();
    } catch {
      // ignore transient polling errors
    }
  }, [enabled, evaluateDue]);

  useEffect(() => {
    if (!enabled) {
      stopAlarmLoop();
      setDueBanner(null);
      return undefined;
    }

    fetchSchedule();
    const fetchId = setInterval(fetchSchedule, 10000);
    const tickId = setInterval(evaluateDue, 1000);
    const onRefresh = () => fetchSchedule();
    const onDashboardData = (e) => {
      if (Array.isArray(e.detail)) {
        scheduleRef.current = e.detail;
        syncNativeAlarms(e.detail);
        evaluateDue();
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchSchedule();
      }
    };

    window.addEventListener('meditrack:refresh', onRefresh);
    window.addEventListener('meditrack:schedule-data', onDashboardData);
    document.addEventListener('visibilitychange', onVisible);
    const cleanupNativeListeners = registerNativeAlarmListeners(() => {
      unlockAudio();
      startAlarmLoop();
      fetchSchedule();
    });

    return () => {
      clearInterval(fetchId);
      clearInterval(tickId);
      window.removeEventListener('meditrack:refresh', onRefresh);
      window.removeEventListener('meditrack:schedule-data', onDashboardData);
      document.removeEventListener('visibilitychange', onVisible);
      cleanupNativeListeners();
      stopAlarmLoop();
    };
  }, [enabled, fetchSchedule, evaluateDue]);

  const snoozeDose = (occurrenceKey, minutes = 10) => {
    stopAlarmLoop();
    setSnoozedUntil((prev) => ({
      ...prev,
      [occurrenceKey]: Date.now() + minutes * 60 * 1000,
    }));
    setDueBanner(null);
  };

  const dismissAlarm = (occurrenceKey) => {
    stopAlarmLoop();
    setDismissedKeys((prev) => ({
      ...prev,
      [occurrenceKey]: true,
    }));
    setDueBanner(null);
  };

  return { dueBanner, setDueBanner, snoozeDose, dismissAlarm };
}
