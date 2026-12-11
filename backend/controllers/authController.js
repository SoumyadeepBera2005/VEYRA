const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { validateRegister, validateLogin, isValidEmail } = require('../validators/authValidator');
const { getUserSettings } = require('../services/scheduleService');

function signToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function register(req, res, next) {
  try {
    const { errors, data } = validateRegister(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [data.email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [data.name, data.email, passwordHash]
    );

    const userId = result.insertId;
    const timezone = typeof req.body.timezone === 'string' && req.body.timezone.trim()
      ? req.body.timezone.trim()
      : 'Asia/Kolkata';

    await pool.query(
      'INSERT INTO user_settings (user_id, notification_enabled, theme, time_format, timezone) VALUES (?, ?, ?, ?, ?)',
      [userId, 1, 'light', '12h', timezone]
    );

    const user = { id: userId, name: data.name, email: data.email };
    const token = signToken(user);
    const settings = {
      notification_enabled: true,
      theme: 'light',
      time_format: '12h',
      timezone,
    };

    return res.status(201).json({ token, user, settings });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { errors, data } = validateLogin(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = ?',
      [data.email]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const userRow = rows[0];
    const match = await bcrypt.compare(data.password, userRow.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = { id: userRow.id, name: userRow.name, email: userRow.email };
    const token = signToken(user);
    const settingsRow = await getUserSettings(userRow.id);

    return res.json({
      token,
      user,
      settings: {
        notification_enabled: Boolean(settingsRow.notification_enabled),
        theme: settingsRow.theme || 'light',
        time_format: settingsRow.time_format || '12h',
        timezone: settingsRow.timezone || 'Asia/Kolkata',
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const settingsRow = await getUserSettings(req.user.id);
    return res.json({
      user: rows[0],
      settings: {
        notification_enabled: Boolean(settingsRow.notification_enabled),
        theme: settingsRow.theme || 'light',
        time_format: settingsRow.time_format || '12h',
        timezone: settingsRow.timezone || 'Asia/Kolkata',
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!name || name.length > 100) {
      return res.status(400).json({ message: 'Name is required (max 100 chars).' });
    }
    if (!isValidEmail(email) || email.length > 150) {
      return res.status(400).json({ message: 'A valid email is required.' });
    }

    const [dup] = await pool.query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, req.user.id]);
    if (dup.length > 0) {
      return res.status(409).json({ message: 'Email is already in use.' });
    }

    await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.user.id]);
    const user = { id: req.user.id, name, email };
    const token = signToken(user);

    return res.json({ user, token });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Current password and new password (min 6 chars) are required.' });
    }

    const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!match) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, me, updateProfile, changePassword };
