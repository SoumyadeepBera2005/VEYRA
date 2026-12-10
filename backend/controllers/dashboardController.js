const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const { pool } = require('../config/db');
const { getUserSettings, generateScheduleForRange } = require('../services/scheduleService');

dayjs.extend(utc);
dayjs.extend(timezone);

async function getDashboard(req, res, next) {
  try {
    const settings = await getUserSettings(req.user.id);
    const tz = settings.timezone || 'Asia/Kolkata';
    const today = dayjs().tz(tz).format('YYYY-MM-DD');
    const weekStart = dayjs().tz(tz).subtract(6, 'day').format('YYYY-MM-DD');

    const { items: weekItems } = await generateScheduleForRange(req.user.id, weekStart, today);

    const todayItems = weekItems.filter((item) => item.date === today);
    const takenToday = todayItems.filter((i) => i.status === 'TAKEN').length;
    const missedToday = todayItems.filter((i) => i.status === 'MISSED').length;
    const skippedToday = todayItems.filter((i) => i.status === 'SKIPPED').length;
    const dueOrCompleted = takenToday + missedToday + skippedToday + todayItems.filter((i) => i.status === 'DUE').length;
    const adherenceRate = dueOrCompleted > 0 ? Math.round((takenToday / dueOrCompleted) * 100) : 100;

    const upcomingReminder =
      todayItems.find((i) => i.status === 'DUE') ||
      todayItems.find((i) => i.status === 'UPCOMING') ||
      null;

    // 7-day adherence series for Recharts
    const weeklyAdherence = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = dayjs().tz(tz).subtract(offset, 'day');
      const dStr = d.format('YYYY-MM-DD');
      const dayItems = weekItems.filter((i) => i.date === dStr);
      const t = dayItems.filter((i) => i.status === 'TAKEN').length;
      const m = dayItems.filter((i) => i.status === 'MISSED').length;
      const s = dayItems.filter((i) => i.status === 'SKIPPED').length;
      const denom = t + m + s;
      weeklyAdherence.push({
        date: dStr,
        label: d.format('ddd'),
        taken: t,
        missed: m,
        skipped: s,
        adherence: denom > 0 ? Math.round((t / denom) * 100) : 0,
      });
    }

    const [recentRows] = await pool.query(
      `SELECT l.id, l.medicine_id, m.medicine_name, m.dosage, l.scheduled_at, l.action_time, l.status
       FROM medicine_logs l
       JOIN medicines m ON m.id = l.medicine_id
       WHERE l.user_id = ?
       ORDER BY COALESCE(l.action_time, l.created_at) DESC
       LIMIT 6`,
      [req.user.id]
    );

    const recentActivity = recentRows.map((row) => ({
      id: row.id,
      medicine_id: row.medicine_id,
      medicine_name: row.medicine_name,
      dosage: row.dosage,
      status: row.status,
      scheduled_at: dayjs.utc(row.scheduled_at).tz(tz).toISOString(),
      action_time: row.action_time ? dayjs.utc(row.action_time).tz(tz).toISOString() : null,
    }));

    const [apptRows] = await pool.query(
      `SELECT id, doctor_name, specialty, clinic_name,
              DATE_FORMAT(appointment_date, '%Y-%m-%d') AS appointment_date,
              TIME_FORMAT(appointment_time, '%H:%i') AS appointment_time,
              status
       FROM doctor_appointments
       WHERE user_id = ? AND status = 'UPCOMING' AND appointment_date >= ?
       ORDER BY appointment_date ASC, appointment_time ASC
       LIMIT 1`,
      [req.user.id, today]
    );

    return res.json({
      today,
      timezone: tz,
      upcoming_reminder: upcomingReminder,
      next_appointment: apptRows[0] || null,
      today_schedule: todayItems,
      stats: {
        taken_today: takenToday,
        missed_today: missedToday,
        skipped_today: skippedToday,
        total_today: todayItems.length,
        adherence_rate: adherenceRate,
      },
      weekly_adherence: weeklyAdherence,
      recent_activity: recentActivity,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard };
