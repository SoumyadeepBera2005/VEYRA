const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const useSsl = process.env.DB_SSL !== 'false';
const dbName = process.env.DB_NAME || 'meditrack_db';

const baseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  timezone: 'Z',
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
};

const pool = mysql.createPool({
  ...baseConfig,
  database: dbName,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function initSchema() {
  // Ensure target database exists
  const adminConn = await mysql.createConnection(baseConfig);
  try {
    await adminConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  } finally {
    await adminConn.end();
  }

  const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
  const rawSql = fs.readFileSync(schemaPath, 'utf8');
  const statements = rawSql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) =>
      s
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim()
    )
    .filter((s) => s.length > 0);

  const connection = await pool.getConnection();
  try {
    for (const statement of statements) {
      await connection.query(statement);
    }
    const [cols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'locker_documents' AND COLUMN_NAME = 'file_data'`,
      [dbName]
    );
    if (cols.length === 0) {
      await connection.query('ALTER TABLE locker_documents ADD COLUMN file_data LONGBLOB NULL AFTER file_size');
    }
  } finally {
    connection.release();
  }
}

module.exports = { pool, initSchema };
