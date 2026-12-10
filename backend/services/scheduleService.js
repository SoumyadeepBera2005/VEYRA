const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const isoWeek = require('dayjs/plugin/isoWeek');
const { pool } = require('../config/db');

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isoWeek);

const GRACE_PERIOD_MINUTES = 60;

async function getUserSettings(userId) {
  const [rows] = await pool.query(
    'SELECT notification_enabled, theme, time_format, timezone FROM user_settings WHERE user_id = ?',
    [userId]
  );
  if (rows.length > 0) {
    return rows[0];
  }
  const defaultSettings = {
    notification_enabled: true,
    theme: 'light',
    time_format: '12h',
    timezone: 'Asia/Kolkata',
  };
  await pool.query(
    'INSERT INTO user_settings (user_id, notification_enabled, theme, time_format, timezone) VALUES (?, ?, ?, ?, ?)',
    [userId, 1, defaultSettings.theme, defaultSettings.time_format, defaultSettings.timezone]
  );
  return defaultSettings;
}

function formatDateOnly(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return dayjs(val).format('YYYY-MM-DD');
  }
  return String(val).slice(0, 10);
}

function toUtcString(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return dayjs.utc(val).format('YYYY-MM-DD HH:mm:ss');
  }
  return dayjs.utc(val).format('YYYY-MM-DD HH:mm:ss');
}

async function generateScheduleForRange(userId, startDate, endDate, medicineIdFilter = null) {
  const settings = await getUserSettings(userId);
  const tz = settings.timezone || 'Asia/Kolkata';

  let medQuery = `
    SELECT id, medicine_name, medicine_type, dosage, frequency, instructions, notes, start_date, end_date, is_active
    FROM medicines
    WHERE user_id = ? AND is_deleted = FALSE AND is_active = TRUE
  `;
  const medParams = [userId];
  if (medicineIdFilter) {
    medQuery += ' AND id = ?';
    medParams.push(Number(medicineIdFilter));
  }

  const [medicines] = await pool.query(medQuery, medParams);
  if (medicines.length === 0) {
    return { items: [], timezone: tz, settings };
  }

  const medicineIds = medicines.map((m) => m.id);
  const [reminders] = await pool.query(
    `SELECT id, medicine_id, reminder_time, is_active FROM reminders WHERE medicine_id IN (?) AND is_active = TRUE`,
    [medicineIds]
  );

  const reminderIds = reminders.map((r) => r.id);
  let reminderDays = [];
  if (reminderIds.length > 0) {
    const [dayRows] = await pool.query(
      `SELECT reminder_id, day_of_week FROM reminder_days WHERE reminder_id IN (?)`,
      [reminderIds]
    );
    reminderDays = dayRows;
  }

  const daysByReminder = new Map();
  for (const row of reminderDays) {
    if (!daysByReminder.has(row.reminder_id)) {
      daysByReminder.set(row.reminder_id, new Set());
    }
    daysByReminder.get(row.reminder_id).add(Number(row.day_of_week));
  }

  const remindersByMed = new Map();
  for (const rem of reminders) {
    if (!remindersByMed.has(rem.medicine_id)) {
      remindersByMed.set(rem.medicine_id, []);
    }
    remindersByMed.get(rem.medicine_id).push({
      ...rem,
      days: daysByReminder.get(rem.id) || new Set(),
    });
  }

  const rangeStartUtc = dayjs.tz(`${startDate} 00:00:00`, tz).utc().format('YYYY-MM-DD HH:mm:ss');
  const rangeEndUtc = dayjs.tz(`${endDate} 23:59:59`, tz).utc().format('YYYY-MM-DD HH:mm:ss');

  const [logs] = await pool.query(
    `SELECT id, medicine_id, scheduled_at, action_time, status, notes
     FROM medicine_logs
     WHERE user_id = ? AND scheduled_at BETWEEN ? AND ?`,
    [userId, rangeStartUtc, rangeEndUtc]
  );

  const logMap = new Map();
  for (const log of logs) {
    const key = `${log.medicine_id}_${toUtcString(log.scheduled_at)}`;
    logMap.set(key, log);
  }

  const now = dayjs();
  const items = [];
  let cursor = dayjs.tz(startDate, tz).startOf('day');
  const endCursor = dayjs.tz(endDate, tz).startOf('day');

  while (!cursor.isAfter(endCursor)) {
    const dateStr = cursor.format('YYYY-MM-DD');
    const weekday = cursor.isoWeekday(); // 1..7

    for (const med of medicines) {
      const medStart = formatDateOnly(med.start_date);
      const medEnd = formatDateOnly(med.end_date);
      if (dateStr < medStart) continue;
      if (medEnd && dateStr > medEnd) continue;

      const medReminders = remindersByMed.get(med.id) || [];
      for (const rem of medReminders) {
        if (med.frequency === 'selected_days' && rem.days.size > 0 && !rem.days.has(weekday)) {
          continue;
        }

        const timeStr = String(rem.reminder_time).slice(0, 8);
        const scheduledLocal = dayjs.tz(`${dateStr} ${timeStr}`, tz);
        const scheduledUtcStr = scheduledLocal.utc().format('YYYY-MM-DD HH:mm:ss');
        const log = logMap.get(`${med.id}_${scheduledUtcStr}`);

        let status;
        let actionTime = null;
        let logId = null;

        if (log) {
          status = log.status;
          actionTime = log.action_time ? dayjs.utc(log.action_time).toISOString() : null;
          logId = log.id;
        } else if (now.isAfter(scheduledLocal.add(GRACE_PERIOD_MINUTES, 'minute'))) {
          status = 'MISSED';
        } else if (!now.isBefore(scheduledLocal)) {
          status = 'DUE';
        } else {
          status = 'UPCOMING';
        }

        items.push({
          occurrence_key: `${med.id}_${scheduledUtcStr}`,
          log_id: logId,
          medicine_id: med.id,
          medicine_name: med.medicine_name,
          medicine_type: med.medicine_type,
          dosage: med.dosage,
          frequency: med.frequency,
          instructions: med.instructions,
          date: dateStr,
          reminder_time: timeStr.slice(0, 5),
          scheduled_at: scheduledLocal.toISOString(),
          scheduled_at_utc: scheduledUtcStr,
          status,
          action_time: actionTime,
          is_logged: Boolean(log),
        });
      }
    }

    cursor = cursor.add(1, 'day');
  }

  items.sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));

  return { items, timezone: tz, settings };
}

module.exports = { getUserSettings, generateScheduleForRange, toUtcString, GRACE_PERIOD_MINUTES };
