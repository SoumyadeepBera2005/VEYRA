const ALLOWED_TYPES = ['tablet', 'capsule', 'syrup', 'injection', 'drops', 'other'];
const ALLOWED_FREQUENCIES = [
  'once_daily',
  'twice_daily',
  'three_times_daily',
  'custom',
  'selected_days',
];

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateMedicinePayload(body) {
  const errors = [];

  const medicineName = typeof body.medicine_name === 'string' ? body.medicine_name.trim() : '';
  const medicineType = typeof body.medicine_type === 'string' ? body.medicine_type.trim().toLowerCase() : '';
  const dosage = typeof body.dosage === 'string' ? body.dosage.trim() : '';
  const frequency = typeof body.frequency === 'string' ? body.frequency.trim().toLowerCase() : '';
  const startDate = typeof body.start_date === 'string' ? body.start_date.trim() : '';
  const endDate = body.end_date ? String(body.end_date).trim() : null;
  const instructions = body.instructions ? String(body.instructions).trim() : null;
  const notes = body.notes ? String(body.notes).trim() : null;
  const isActive = body.is_active === undefined ? true : Boolean(body.is_active);

  if (!medicineName || medicineName.length > 150) {
    errors.push('Medicine name is required (1-150 characters).');
  }
  if (!ALLOWED_TYPES.includes(medicineType)) {
    errors.push(`Medicine type must be one of: ${ALLOWED_TYPES.join(', ')}.`);
  }
  if (!dosage || dosage.length > 100) {
    errors.push('Dosage is required (max 100 characters).');
  }
  if (!ALLOWED_FREQUENCIES.includes(frequency)) {
    errors.push(`Frequency must be one of: ${ALLOWED_FREQUENCIES.join(', ')}.`);
  }
  if (!DATE_RE.test(startDate)) {
    errors.push('Valid start_date (YYYY-MM-DD) is required.');
  }
  if (endDate !== null && endDate !== '') {
    if (!DATE_RE.test(endDate)) {
      errors.push('end_date must be a valid date (YYYY-MM-DD).');
    } else if (DATE_RE.test(startDate) && endDate < startDate) {
      errors.push('end_date must be on or after start_date.');
    }
  }

  const rawTimes = Array.isArray(body.reminder_times) ? body.reminder_times : [];
  const reminderTimes = [...new Set(rawTimes.map((t) => String(t).trim()).filter(Boolean))];
  if (reminderTimes.length === 0) {
    errors.push('At least one reminder time is required.');
  } else {
    for (const t of reminderTimes) {
      if (!TIME_RE.test(t)) {
        errors.push(`Invalid reminder time "${t}". Use HH:MM (24-hour).`);
        break;
      }
    }
  }

  const rawDays = Array.isArray(body.reminder_days) ? body.reminder_days : [];
  const reminderDays = [...new Set(rawDays.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))];
  if (frequency === 'selected_days' && reminderDays.length === 0) {
    errors.push('At least one weekday (1-7) is required for selected_days frequency.');
  }

  return {
    errors,
    data: {
      medicine_name: medicineName,
      medicine_type: medicineType,
      dosage,
      frequency,
      start_date: startDate,
      end_date: endDate || null,
      instructions,
      notes,
      is_active: isActive,
      reminder_times: reminderTimes.map((t) => (t.length === 5 ? `${t}:00` : t)),
      reminder_days: reminderDays,
    },
  };
}

module.exports = { validateMedicinePayload, ALLOWED_TYPES, ALLOWED_FREQUENCIES };
