const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const hasPostgres = Boolean(process.env.DATABASE_URL);
let pool = null;

if (hasPostgres) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost')
      ? false
      : { rejectUnauthorized: false },
  });
}

// Local JSON fallback only used when DATABASE_URL is not configured (for quick localhost demos).
// In production on Render + Neon, DATABASE_URL is set and all data lives in Postgres.
const localFilePath = path.join(__dirname, '.local-store.json');

function readLocalStore() {
  if (!fs.existsSync(localFilePath)) {
    return { nextUserId: 1, nextAdviceId: 1, users: [], advice: [] };
  }
  const raw = fs.readFileSync(localFilePath, 'utf8');
  return JSON.parse(raw);
}

function writeLocalStore(store) {
  fs.writeFileSync(localFilePath, JSON.stringify(store, null, 2));
}

async function initDb() {
  if (hasPostgres) {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(sql);
    console.log('Connected to PostgreSQL and ensured tables exist.');
  } else {
    if (!fs.existsSync(localFilePath)) {
      writeLocalStore({ nextUserId: 1, nextAdviceId: 1, users: [], advice: [] });
    }
    console.log('DATABASE_URL not set - using local dev store (backend/db/.local-store.json).');
  }
}

async function findUserByEmail(email) {
  if (hasPostgres) {
    const result = await pool.query(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  }
  const store = readLocalStore();
  return store.users.find((u) => u.email === email) || null;
}

async function createUser({ name, email, passwordHash }) {
  if (hasPostgres) {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash]
    );
    return result.rows[0];
  }
  const store = readLocalStore();
  const newUser = {
    id: store.nextUserId++,
    name,
    email,
    password_hash: passwordHash,
    created_at: new Date().toISOString(),
  };
  store.users.push(newUser);
  writeLocalStore(store);
  return {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    created_at: newUser.created_at,
  };
}

async function createAdviceRecord(record) {
  if (hasPostgres) {
    const result = await pool.query(
      `INSERT INTO advice_history (
        user_id, project_name, expected_users, storage_gb, monthly_budget,
        server_control, cloud_skill, custom_code, recommended_model, reasons, costs
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *`,
      [
        record.user_id,
        record.project_name,
        record.expected_users,
        record.storage_gb,
        record.monthly_budget,
        record.server_control,
        record.cloud_skill,
        record.custom_code,
        record.recommended_model,
        JSON.stringify(record.reasons),
        JSON.stringify(record.costs),
      ]
    );
    return formatRow(result.rows[0]);
  }
  const store = readLocalStore();
  const newRecord = {
    id: store.nextAdviceId++,
    ...record,
    created_at: new Date().toISOString(),
  };
  store.advice.unshift(newRecord);
  writeLocalStore(store);
  return newRecord;
}

async function getAdviceByUser(userId) {
  if (hasPostgres) {
    const result = await pool.query(
      `SELECT * FROM advice_history
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows.map(formatRow);
  }
  const store = readLocalStore();
  return store.advice
    .filter((a) => a.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

async function getAdviceByIdForUser(id, userId) {
  if (hasPostgres) {
    const result = await pool.query(
      `SELECT * FROM advice_history
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    return result.rows[0] ? formatRow(result.rows[0]) : null;
  }
  const store = readLocalStore();
  return store.advice.find((a) => a.id === id && a.user_id === userId) || null;
}

async function deleteAdviceByIdForUser(id, userId) {
  if (hasPostgres) {
    const result = await pool.query(
      `DELETE FROM advice_history
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );
    return result.rowCount > 0;
  }
  const store = readLocalStore();
  const before = store.advice.length;
  store.advice = store.advice.filter((a) => !(a.id === id && a.user_id === userId));
  if (store.advice.length === before) return false;
  writeLocalStore(store);
  return true;
}

function formatRow(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    project_name: row.project_name,
    expected_users: Number(row.expected_users),
    storage_gb: Number(row.storage_gb),
    monthly_budget: Number(row.monthly_budget),
    server_control: row.server_control,
    cloud_skill: row.cloud_skill,
    custom_code: row.custom_code,
    recommended_model: row.recommended_model,
    reasons: row.reasons,
    costs: row.costs,
    created_at: row.created_at,
  };
}

module.exports = {
  initDb,
  hasPostgres,
  findUserByEmail,
  createUser,
  createAdviceRecord,
  getAdviceByUser,
  getAdviceByIdForUser,
  deleteAdviceByIdForUser,
};
