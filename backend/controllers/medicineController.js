const { pool } = require('../config/db');
const { validateMedicinePayload } = require('../validators/medicineValidator');

async function attachRemindersToMedicines(medicines) {
  if (medicines.length === 0) return [];
  const medIds = medicines.map((m) => m.id);
  const [reminders] = await pool.query(
    'SELECT id, medicine_id, reminder_time, is_active FROM reminders WHERE medicine_id IN (?) ORDER BY reminder_time ASC',
    [medIds]
  );

  const remIds = reminders.map((r) => r.id);
  let dayRows = [];
  if (remIds.length > 0) {
    const [rows] = await pool.query(
      'SELECT reminder_id, day_of_week FROM reminder_days WHERE reminder_id IN (?) ORDER BY day_of_week ASC',
      [remIds]
    );
    dayRows = rows;
  }

  const daysByRem = new Map();
  for (const row of dayRows) {
    if (!daysByRem.has(row.reminder_id)) daysByRem.set(row.reminder_id, []);
    daysByRem.get(row.reminder_id).push(Number(row.day_of_week));
  }

  const remByMed = new Map();
  for (const rem of reminders) {
    if (!remByMed.has(rem.medicine_id)) remByMed.set(rem.medicine_id, []);
    remByMed.get(rem.medicine_id).push({
      id: rem.id,
      reminder_time: String(rem.reminder_time).slice(0, 5),
      is_active: Boolean(rem.is_active),
      days: daysByRem.get(rem.id) || [],
    });
  }

  return medicines.map((m) => {
    const medReminders = remByMed.get(m.id) || [];
    const reminderTimes = medReminders.map((r) => r.reminder_time);
    const reminderDays = medReminders.length > 0 ? medReminders[0].days : [];
    return {
      ...m,
      is_active: Boolean(m.is_active),
      reminders: medReminders,
      reminder_times: reminderTimes,
      reminder_days: reminderDays,
    };
  });
}

async function listMedicines(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, medicine_name, medicine_type, dosage, frequency, instructions, notes,
              DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
              DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
              is_active, created_at, updated_at
       FROM medicines
       WHERE user_id = ? AND is_deleted = FALSE
       ORDER BY is_active DESC, created_at DESC`,
      [req.user.id]
    );
    const medicines = await attachRemindersToMedicines(rows);
    return res.json({ medicines });
  } catch (err) {
    return next(err);
  }
}

async function getMedicineById(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, medicine_name, medicine_type, dosage, frequency, instructions, notes,
              DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
              DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
              is_active, created_at, updated_at
       FROM medicines
       WHERE id = ? AND user_id = ? AND is_deleted = FALSE`,
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Medicine not found.' });
    }
    const [medicine] = await attachRemindersToMedicines(rows);
    return res.json({ medicine });
  } catch (err) {
    return next(err);
  }
}

async function createMedicine(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { errors, data } = validateMedicinePayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    await connection.beginTransaction();

    const [medResult] = await connection.query(
      `INSERT INTO medicines (user_id, medicine_name, medicine_type, dosage, frequency, instructions, notes, start_date, end_date, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        data.medicine_name,
        data.medicine_type,
        data.dosage,
        data.frequency,
        data.instructions,
        data.notes,
        data.start_date,
        data.end_date,
        data.is_active ? 1 : 0,
      ]
    );

    const medicineId = medResult.insertId;

    for (const time of data.reminder_times) {
      const [remResult] = await connection.query(
        'INSERT INTO reminders (medicine_id, reminder_time, is_active) VALUES (?, ?, 1)',
        [medicineId, time]
      );
      if (data.frequency === 'selected_days' && data.reminder_days.length > 0) {
        const dayValues = data.reminder_days.map((d) => [remResult.insertId, d]);
        await connection.query('INSERT INTO reminder_days (reminder_id, day_of_week) VALUES ?', [dayValues]);
      }
    }

    await connection.commit();

    const [rows] = await pool.query(
      `SELECT id, user_id, medicine_name, medicine_type, dosage, frequency, instructions, notes,
              DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
              DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
              is_active, created_at, updated_at
       FROM medicines WHERE id = ?`,
      [medicineId]
    );
    const [medicine] = await attachRemindersToMedicines(rows);
    return res.status(201).json({ medicine });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}

async function updateMedicine(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const [existing] = await connection.query(
      'SELECT id FROM medicines WHERE id = ? AND user_id = ? AND is_deleted = FALSE',
      [req.params.id, req.user.id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Medicine not found.' });
    }

    const { errors, data } = validateMedicinePayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    await connection.beginTransaction();

    await connection.query(
      `UPDATE medicines
       SET medicine_name = ?, medicine_type = ?, dosage = ?, frequency = ?,
           instructions = ?, notes = ?, start_date = ?, end_date = ?, is_active = ?
       WHERE id = ? AND user_id = ?`,
      [
        data.medicine_name,
        data.medicine_type,
        data.dosage,
        data.frequency,
        data.instructions,
        data.notes,
        data.start_date,
        data.end_date,
        data.is_active ? 1 : 0,
        req.params.id,
        req.user.id,
      ]
    );

    await connection.query('DELETE FROM reminders WHERE medicine_id = ?', [req.params.id]);

    for (const time of data.reminder_times) {
      const [remResult] = await connection.query(
        'INSERT INTO reminders (medicine_id, reminder_time, is_active) VALUES (?, ?, 1)',
        [req.params.id, time]
      );
      if (data.frequency === 'selected_days' && data.reminder_days.length > 0) {
        const dayValues = data.reminder_days.map((d) => [remResult.insertId, d]);
        await connection.query('INSERT INTO reminder_days (reminder_id, day_of_week) VALUES ?', [dayValues]);
      }
    }

    await connection.commit();

    const [rows] = await pool.query(
      `SELECT id, user_id, medicine_name, medicine_type, dosage, frequency, instructions, notes,
              DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
              DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
              is_active, created_at, updated_at
       FROM medicines WHERE id = ?`,
      [req.params.id]
    );
    const [medicine] = await attachRemindersToMedicines(rows);
    return res.json({ medicine });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}

async function toggleMedicineStatus(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id, is_active FROM medicines WHERE id = ? AND user_id = ? AND is_deleted = FALSE',
      [req.params.id, req.user.id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Medicine not found.' });
    }

    const nextActive = req.body.is_active !== undefined
      ? Boolean(req.body.is_active)
      : !Boolean(existing[0].is_active);

    await pool.query(
      'UPDATE medicines SET is_active = ? WHERE id = ? AND user_id = ?',
      [nextActive ? 1 : 0, req.params.id, req.user.id]
    );

    return res.json({ id: Number(req.params.id), is_active: nextActive });
  } catch (err) {
    return next(err);
  }
}

async function deleteMedicine(req, res, next) {
  try {
    const [result] = await pool.query(
      'UPDATE medicines SET is_deleted = TRUE, is_active = FALSE WHERE id = ? AND user_id = ? AND is_deleted = FALSE',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Medicine not found.' });
    }
    return res.json({ message: 'Medicine deleted (history preserved).' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  toggleMedicineStatus,
  deleteMedicine,
};
