const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { pool } = require('../config/db');

const LOCKER_DIR = path.resolve(__dirname, '../uploads/locker');
fs.mkdirSync(LOCKER_DIR, { recursive: true });

const ALLOWED_MIMES = new Map([
  ['application/pdf', '.pdf'],
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const ALLOWED_CATEGORIES = ['prescription', 'lab_report', 'discharge_summary', 'insurance', 'other'];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, LOCKER_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIMES.get(file.mimetype) || '';
    const safeName = `${crypto.randomUUID()}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      const err = new Error('Only PDF, JPG, PNG, and WEBP files are allowed.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

async function listDocuments(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, title, category, original_filename, mime_type, file_size, notes, created_at
       FROM locker_documents
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json({ documents: rows });
  } catch (err) {
    return next(err);
  }
}

async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select a file to upload.' });
    }

    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const categoryRaw = typeof req.body.category === 'string' ? req.body.category.trim().toLowerCase() : 'prescription';
    const category = ALLOWED_CATEGORIES.includes(categoryRaw) ? categoryRaw : 'other';
    const notes = req.body.notes ? String(req.body.notes).trim().slice(0, 1000) : null;

    if (!title || title.length > 150) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ message: 'Document title is required (max 150 characters).' });
    }

    const safeOriginalName = path.basename(req.file.originalname).slice(0, 255);

    const [result] = await pool.query(
      `INSERT INTO locker_documents
         (user_id, title, category, original_filename, stored_filename, mime_type, file_size, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title,
        category,
        safeOriginalName,
        req.file.filename,
        req.file.mimetype,
        req.file.size,
        notes,
      ]
    );

    const [rows] = await pool.query(
      `SELECT id, title, category, original_filename, mime_type, file_size, notes, created_at
       FROM locker_documents WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({ document: rows[0] });
  } catch (err) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    return next(err);
  }
}

async function downloadDocument(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, original_filename, stored_filename, mime_type
       FROM locker_documents
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    const doc = rows[0];
    const safeStored = path.basename(doc.stored_filename);
    const fullPath = path.join(LOCKER_DIR, safeStored);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ message: 'Document file is missing from storage.' });
    }

    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${encodeURIComponent(doc.original_filename)}"`
    );

    return res.sendFile(fullPath);
  } catch (err) {
    return next(err);
  }
}

async function deleteDocument(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, stored_filename FROM locker_documents WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    const safeStored = path.basename(rows[0].stored_filename);
    const fullPath = path.join(LOCKER_DIR, safeStored);

    await pool.query('DELETE FROM locker_documents WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);

    fs.unlink(fullPath, () => {});

    return res.json({ message: 'Document deleted from locker.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  upload,
  listDocuments,
  uploadDocument,
  downloadDocument,
  deleteDocument,
};
