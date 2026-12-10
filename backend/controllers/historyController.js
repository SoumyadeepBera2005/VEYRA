const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const { pool } = require('../config/db');
const { getUserSettings, generateScheduleForRange } = require('../services/scheduleService');

dayjs.extend(utc);
dayjs.extend(timezone);

async function getHistory(req, res, next) {
  try {
    const settings = await getUserSettings(req.user.id);
    const tz = settings.timezone || 'Asia/Kolkata';

    const endDate = req.query.end_date || dayjs().tz(tz).format('YYYY-MM-DD');
    const startDate = req.query.start_date || dayjs().tz(tz).subtract(29, 'day').format('YYYY-MM-DD');
    const medicineId = req.query.medicine_id || null;
    const statusFilter = req.query.status ? String(req.query.status).toUpperCase() : null;

    // Combine explicit logs (including deleted/paused medicines) + past unactioned scheduled doses
    const rangeStartUtc = dayjs.tz(`${startDate} 00:00:00`, tz).utc().format('YYYY-MM-DD HH:mm:ss');
    const rangeEndUtc = dayjs.tz(`${endDate} 23:59:59`, tz).utc().format('YYYY-MM-DD HH:mm:ss');

    let logSql = `
      SELECT l.id AS log_id, l.medicine_id, m.medicine_name, m.medicine_type, m.dosage,
             l.scheduled_at, l.action_time, l.status, l.notes
      FROM medicine_logs l
      JOIN medicines m ON m.id = l.medicine_id
      WHERE l.user_id = ? AND l.scheduled_at BETWEEN ? AND ?
    `;
    const logParams = [req.user.id, rangeStartUtc, rangeEndUtc];
    if (medicineId) {
      logSql += ' AND l.medicine_id = ?';
      logParams.push(Number(medicineId));
    }

    const [loggedRows] = await pool.query(logSql, logParams);

    const recordMap = new Map();
    for (const row of loggedRows) {
      const scheduledUtc = dayjs.utc(row.scheduled_at).format('YYYY-MM-DD HH:mm:ss');
      const localDt = dayjs.utc(row.scheduled_at).tz(tz);
      recordMap.set(`${row.medicine_id}_${scheduledUtc}`, {
        occurrence_key: `${row.medicine_id}_${scheduledUtc}`,
        log_id: row.log_id,
        medicine_id: row.medicine_id,
        medicine_name: row.medicine_name,
        medicine_type: row.medicine_type,
        dosage: row.dosage,
        date: localDt.format('YYYY-MM-DD'),
        reminder_time: localDt.format('HH:mm'),
        scheduled_at: localDt.toISOString(),
        scheduled_at_utc: scheduledUtc,
        action_time: row.action_time ? dayjs.utc(row.action_time).toISOString() : null,
        status: row.status,
        notes: row.notes,
      });
    }

    // Also include unactioned MISSED doses from active schedules in the date range
    const { items: scheduledItems } = await generateScheduleForRange(req.user.id, startDate, endDate, medicineId);
    for (const item of scheduledItems) {
      if (!recordMap.has(item.occurrence_key) && item.status === 'MISSED') {
        recordMap.set(item.occurrence_key, {
          occurrence_key: item.occurrence_key,
          log_id: null,
          medicine_id: item.medicine_id,
          medicine_name: item.medicine_name,
          medicine_type: item.medicine_type,
          dosage: item.dosage,
          date: item.date,
          reminder_time: item.reminder_time,
          scheduled_at: item.scheduled_at,
          scheduled_at_utc: item.scheduled_at_utc,
          action_time: null,
          status: 'MISSED',
          notes: null,
        });
      }
    }

    let records = Array.from(recordMap.values());
    if (statusFilter && ['TAKEN', 'MISSED', 'SKIPPED'].includes(statusFilter)) {
      records = records.filter((r) => r.status === statusFilter);
    }

    records.sort((a, b) => new Date(b.scheduled_at) - new Date(a.scheduled_at));

    const summary = {
      taken: records.filter((r) => r.status === 'TAKEN').length,
      missed: records.filter((r) => r.status === 'MISSED').length,
      skipped: records.filter((r) => r.status === 'SKIPPED').length,
      total: records.length,
    };

    return res.json({
      start_date: startDate,
      end_date: endDate,
      timezone: tz,
      summary,
      history: records,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getHistory };
