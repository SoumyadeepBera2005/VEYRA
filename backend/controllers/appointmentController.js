const { pool } = require('../config/db');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

async function listAppointments(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, doctor_name, specialty, clinic_name,
              DATE_FORMAT(appointment_date, '%Y-%m-%d') AS appointment_date,
              TIME_FORMAT(appointment_time, '%H:%i') AS appointment_time,
              notes, status, created_at
       FROM doctor_appointments
       WHERE user_id = ?
       ORDER BY appointment_date ASC, appointment_time ASC`,
      [req.user.id]
    );
    return res.json({ appointments: rows });
  } catch (err) {
    return next(err);
  }
}

async function createAppointment(req, res, next) {
  try {
    const doctorName = typeof req.body.doctor_name === 'string' ? req.body.doctor_name.trim() : '';
    const specialty = req.body.specialty ? String(req.body.specialty).trim().slice(0, 100) : null;
    const clinicName = req.body.clinic_name ? String(req.body.clinic_name).trim().slice(0, 150) : null;
    const appointmentDate = typeof req.body.appointment_date === 'string' ? req.body.appointment_date.trim() : '';
    const appointmentTimeRaw = req.body.appointment_time ? String(req.body.appointment_time).trim() : '';
    const notes = req.body.notes ? String(req.body.notes).trim().slice(0, 1000) : null;

    if (!doctorName || doctorName.length > 150) {
      return res.status(400).json({ message: 'Doctor name is required (max 150 characters).' });
    }
    if (!DATE_RE.test(appointmentDate)) {
      return res.status(400).json({ message: 'Valid appointment date (YYYY-MM-DD) is required.' });
    }
    if (appointmentTimeRaw && !TIME_RE.test(appointmentTimeRaw)) {
      return res.status(400).json({ message: 'Invalid appointment time format.' });
    }

    const appointmentTime = appointmentTimeRaw
      ? appointmentTimeRaw.length === 5
        ? `${appointmentTimeRaw}:00`
        : appointmentTimeRaw
      : null;

    const [result] = await pool.query(
      `INSERT INTO doctor_appointments
         (user_id, doctor_name, specialty, clinic_name, appointment_date, appointment_time, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'UPCOMING')`,
      [req.user.id, doctorName, specialty, clinicName, appointmentDate, appointmentTime, notes]
    );

    const [rows] = await pool.query(
      `SELECT id, doctor_name, specialty, clinic_name,
              DATE_FORMAT(appointment_date, '%Y-%m-%d') AS appointment_date,
              TIME_FORMAT(appointment_time, '%H:%i') AS appointment_time,
              notes, status, created_at
       FROM doctor_appointments WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({ appointment: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function updateAppointmentStatus(req, res, next) {
  try {
    const status = typeof req.body.status === 'string' ? req.body.status.trim().toUpperCase() : '';
    if (!['UPCOMING', 'COMPLETED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ message: 'Status must be UPCOMING, COMPLETED, or CANCELLED.' });
    }

    const [result] = await pool.query(
      'UPDATE doctor_appointments SET status = ? WHERE id = ? AND user_id = ?',
      [status, req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    return res.json({ id: Number(req.params.id), status });
  } catch (err) {
    return next(err);
  }
}

async function deleteAppointment(req, res, next) {
  try {
    const [result] = await pool.query(
      'DELETE FROM doctor_appointments WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }
    return res.json({ message: 'Appointment deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listAppointments,
  createAppointment,
  updateAppointmentStatus,
  deleteAppointment,
};
