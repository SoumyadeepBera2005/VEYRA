import dayjs from 'dayjs';

export const MEDICINE_TYPES = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'capsule', label: 'Capsule' },
  { value: 'syrup', label: 'Syrup' },
  { value: 'injection', label: 'Injection' },
  { value: 'drops', label: 'Drops' },
  { value: 'other', label: 'Other' },
];

export const FREQUENCY_OPTIONS = [
  { value: 'once_daily', label: 'Once daily', defaultTimes: ['09:00'] },
  { value: 'twice_daily', label: 'Twice daily', defaultTimes: ['09:00', '21:00'] },
  { value: 'three_times_daily', label: 'Three times daily', defaultTimes: ['08:00', '14:00', '21:00'] },
  { value: 'custom', label: 'Custom schedule', defaultTimes: ['09:00'] },
  { value: 'selected_days', label: 'Selected days', defaultTimes: ['09:00'] },
];

export const WEEKDAYS = [
  { value: 1, short: 'Mon', full: 'Monday' },
  { value: 2, short: 'Tue', full: 'Tuesday' },
  { value: 3, short: 'Wed', full: 'Wednesday' },
  { value: 4, short: 'Thu', full: 'Thursday' },
  { value: 5, short: 'Fri', full: 'Friday' },
  { value: 6, short: 'Sat', full: 'Saturday' },
  { value: 7, short: 'Sun', full: 'Sunday' },
];

export function formatTimeStr(timeStr, timeFormat = '12h') {
  if (!timeStr) return '';
  const [h, m] = String(timeStr).split(':');
  const d = dayjs().hour(Number(h || 0)).minute(Number(m || 0));
  return timeFormat === '24h' ? d.format('HH:mm') : d.format('h:mm A');
}

export function formatDateTime(isoStr, timeFormat = '12h') {
  if (!isoStr) return '';
  const d = dayjs(isoStr);
  return timeFormat === '24h' ? d.format('MMM D, YYYY HH:mm') : d.format('MMM D, YYYY h:mm A');
}

export function getFrequencyLabel(freq) {
  const found = FREQUENCY_OPTIONS.find((f) => f.value === freq);
  return found ? found.label : freq;
}

export function getStatusBadge(status) {
  switch (status) {
    case 'TAKEN':
      return 'bg-green-50 text-green-700 border-green-200';
    case 'MISSED':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'SKIPPED':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'DUE':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'UPCOMING':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
