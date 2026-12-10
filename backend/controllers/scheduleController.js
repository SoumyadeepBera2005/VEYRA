const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const { pool } = require('../config/db');
const { generateScheduleForRange, getUserSettings } = require('../services/scheduleService');

dayjs.extend(utc);
dayjs.extend(timezone);

async function getSchedule(req, res, next) {
  try {
    const settings = await getUserSettings(req.user.id);
    const tz = settings.timezone || 'Asia/Kolkata';
    const today = dayjs().tz(tz).format('YYYY-MM-DD');

    const startDate = req.query.start_date || req.query.date || today;
    const endDate = req.query.end_date || startDate;
    const medicineId = req.query.medicine_id || null;

    const result = await generateScheduleForRange(req.user.id, startDate, endDate, medicineId);
    return res.json({
      start_date: startDate,
      end_date: endDate,
      timezone: result.timezone,
      schedule: result.items,
    });
  } catch (err) {
    return next(err);
  }
}

async function logDose(req, res, next) {
  try {
    const medicineId = Number(req.body.medicine_id);
    const scheduledAtRaw = req.body.scheduled_at;
    const status = typeof req.body.status === 'string' ? req.body.status.trim().toUpperCase() : '';
    const notes = req.body.notes ? String(req.body.notes).trim() : null;

    if (!medicineId || !scheduledAtRaw || !['TAKEN', 'SKIPPED', 'MISSED'].includes(status)) {
      return res.status(400).json({
        message: 'medicine_id, scheduled_at, and status (TAKEN, SKIPPED, or MISSED) are required.',
      });
    }

    const [meds] = await pool.query(
      'SELECT id FROM medicines WHERE id = ? AND user_id = ?',
      [medicineId, req.user.id]
    );
    if (meds.length === 0) {
      return res.status(404).json({ message: 'Medicine not found.' });
    }

    const scheduledUtc = dayjs(scheduledAtRaw).utc().format('YYYY-MM-DD HH:mm:ss');
    const actionUtc = status === 'MISSED' ? null : dayjs().utc().format('YYYY-MM-DD HH:mm:ss');

    await pool.query(
      `INSERT INTO medicine_logs (user_id, medicine_id, scheduled_at, action_time, status, notes)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         action_time = VALUES(action_time),
         notes = COALESCE(VALUES(notes), notes)`,
      [req.user.id, medicineId, scheduledUtc, actionUtc, status, notes]
    );

    const [rows] = await pool.query(
      `SELECT id, medicine_id, scheduled_at, action_time, status, notes
       FROM medicine_logs WHERE medicine_id = ? AND scheduled_at = ?`,
      [medicineId, scheduledUtc]
    );

    return res.status(201).json({ log: rows[0] });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getSchedule, logDose };
