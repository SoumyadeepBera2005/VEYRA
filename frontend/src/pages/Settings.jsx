import { useState, useEffect } from 'react';
import { Bell, CheckCircle2, Info, Volume2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { playAlarmChime, unlockAudio } from '../utils/alarmSound';
import { showSafeNotification } from '../hooks/useReminderNotifier';
import {
  isNativeApp,
  requestNativeNotificationPermission,
  triggerNativeTestNotification,
} from '../utils/nativeAlarmScheduler';

const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
];

export default function Settings() {
  const { settings, setSettings } = useAuth();
  const [notificationEnabled, setNotificationEnabled] = useState(true);
  const [timeFormat, setTimeFormat] = useState('12h');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [permState, setPermState] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (settings) {
      setNotificationEnabled(Boolean(settings.notification_enabled));
      setTimeFormat(settings.time_format || '12h');
      setTimezone(settings.timezone || 'Asia/Kolkata');
    }
  }, [settings]);

  const requestNotificationPermission = async () => {
    if (isNativeApp()) {
      const granted = await requestNativeNotificationPermission();
      setPermState(granted ? 'granted' : 'denied');
      return;
    }
    if (typeof Notification === 'undefined') return;
    const result = await Notification.requestPermission();
    setPermState(result);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await api.put('/settings', {
        notification_enabled: notificationEnabled,
        time_format: timeFormat,
        timezone,
      });
      setSettings(res.data.settings);
      setSavedMsg('Settings saved successfully.');
    } finally {
      setSaving(false);
    }
  };

  const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const tzOptions = Array.from(new Set([detectedTz, ...COMMON_TIMEZONES].filter(Boolean)));

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your notification, time format, and timezone preferences.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-[#16A34A] text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
        {/* Notifications */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Browser Notifications</h2>
              <p className="text-xs text-slate-500">
                Show desktop/browser alerts when a scheduled dose is due.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNotificationEnabled((v) => !v)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border min-h-[44px] ${
                notificationEnabled
                  ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {notificationEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-slate-600">
              <Bell className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0F172A]">
                  Browser permission: <span className="capitalize">{permState}</span>
                </p>
                <p className="mt-0.5">
                  Permission is needed to display medicine alerts while MediTrack is open. Standard browser timers cannot guarantee delivery when your browser is closed or your device is asleep.
                </p>
              </div>
            </div>
            {permState !== 'granted' && permState !== 'unsupported' && (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 shrink-0 min-h-[40px]"
              >
                Allow Alerts
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                playAlarmChime();
                if (isNativeApp()) {
                  triggerNativeTestNotification();
                } else {
                  showSafeNotification('VEYRA Test Alarm', {
                    body: 'Your medicine reminder alarm and notifications are working!',
                  });
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 shrink-0 min-h-[40px] inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4 text-[#2563EB]" /> Test Alarm
            </button>
          </div>
        </div>

        {/* Time Format */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Time Format</label>
          <select
            value={timeFormat}
            onChange={(e) => setTimeFormat(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm min-h-[44px]"
          >
            <option value="12h">12-hour (e.g. 9:00 AM)</option>
            <option value="24h">24-hour (e.g. 21:00)</option>
          </select>
        </div>

        {/* Time Zone */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Time Zone</label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm min-h-[44px]"
          >
            {tzOptions.map((tz) => (
              <option key={tz} value={tz}>
                {tz} {tz === detectedTz ? '(Device detected)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-500">
          <Info className="w-4 h-4 shrink-0" />
          <span>Light theme is active in v1. Dark mode is scheduled for Phase 2.</span>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 min-h-[44px]"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
