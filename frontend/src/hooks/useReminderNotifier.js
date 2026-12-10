import { useEffect, useRef, useState, useCallback } from 'react';
import api from '../services/api';
import { unlockAudio, startAlarmLoop, stopAlarmLoop } from '../utils/alarmSound';

const GRACE_MS = 60 * 60 * 1000;

export function useReminderNotifier(enabled) {
  const notifiedRef = useRef(new Set());
  const scheduleRef = useRef([]);
  const [dueBanner, setDueBanner] = useState(null);
  const [snoozedUntil, setSnoozedUntil] = useState({});
  const [dismissedKeys, setDismissedKeys] = useState({});

  // Unlock browser AudioContext on first user interaction
  useEffect(() => {
    const onInteract = () => unlockAudio();
    window.addEventListener('pointerdown', onInteract, { passive: true });
    window.addEventListener('keydown', onInteract, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onInteract);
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

      if (
        !notifiedRef.current.has(dueDose.occurrence_key) &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        notifiedRef.current.add(dueDose.occurrence_key);
        new Notification(`Medicine Reminder: ${dueDose.medicine_name}`, {
          body: `${dueDose.dosage}${dueDose.instructions ? ` (${dueDose.instructions})` : ''} — Scheduled for ${dueDose.reminder_time}`,
          requireInteraction: true,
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
      scheduleRef.current = res.data?.today_schedule || [];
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
    const fetchId = setInterval(fetchSchedule, 20000);
    const tickId = setInterval(evaluateDue, 2000);
    const onRefresh = () => fetchSchedule();
    window.addEventListener('meditrack:refresh', onRefresh);

    return () => {
      clearInterval(fetchId);
      clearInterval(tickId);
      window.removeEventListener('meditrack:refresh', onRefresh);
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
