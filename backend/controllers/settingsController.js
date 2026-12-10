const { pool } = require('../config/db');
const { getUserSettings } = require('../services/scheduleService');

async function getSettings(req, res, next) {
  try {
    const settings = await getUserSettings(req.user.id);
    return res.json({
      settings: {
        notification_enabled: Boolean(settings.notification_enabled),
        theme: settings.theme || 'light',
        time_format: settings.time_format || '12h',
        timezone: settings.timezone || 'Asia/Kolkata',
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const current = await getUserSettings(req.user.id);
    const notificationEnabled =
      req.body.notification_enabled !== undefined
        ? Boolean(req.body.notification_enabled)
        : Boolean(current.notification_enabled);

    const theme = req.body.theme === 'dark' ? 'dark' : req.body.theme === 'light' ? 'light' : current.theme;
    const timeFormat = req.body.time_format === '24h' ? '24h' : req.body.time_format === '12h' ? '12h' : current.time_format;
    const timezone =
      typeof req.body.timezone === 'string' && req.body.timezone.trim()
        ? req.body.timezone.trim().slice(0, 64)
        : current.timezone;

    await pool.query(
      `INSERT INTO user_settings (user_id, notification_enabled, theme, time_format, timezone)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         notification_enabled = VALUES(notification_enabled),
         theme = VALUES(theme),
         time_format = VALUES(time_format),
         timezone = VALUES(timezone)`,
      [req.user.id, notificationEnabled ? 1 : 0, theme, timeFormat, timezone]
    );

    return res.json({
      settings: {
        notification_enabled: notificationEnabled,
        theme,
        time_format: timeFormat,
        timezone,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getSettings, updateSettings };
