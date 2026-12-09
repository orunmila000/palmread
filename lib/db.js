'use strict';
// Postgres storage for accounts, readings and credit grants. Optional: without DATABASE_URL the
// site still works with signed reading links (accounts and admin are disabled).
const { Pool } = require('pg');
const URL_ = process.env.DATABASE_URL || '';
const enabled = !!URL_;
let pool = null;
if (enabled) {
  const host = (URL_.split('@')[1] || '').split('/')[0].split(':')[0];
  const local = !host.includes('.'); // localhost, IPs-with-dots? no: Render internal hostnames like dpg-xxx-a have no dot
  pool = new Pool({ connectionString: URL_, ssl: local || process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false }, max: 5 });
  pool.on('error', (e) => console.error('[db] pool error', e.message));
}
const q = (text, params) => pool.query(text, params);

async function migrate() {
  if (!enabled) return;
  await q(`CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    pass_hash TEXT NOT NULL,
    free_credits INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS readings (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reference TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL,
    answers JSONB NOT NULL,
    title TEXT,
    amount_minor INT NOT NULL DEFAULT 0,
    currency TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS credit_log (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    delta INT NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q('CREATE INDEX IF NOT EXISTS readings_user_idx ON readings(user_id)');
}

const findUserByEmail = async (email) => (await q('SELECT * FROM users WHERE email=$1', [email])).rows[0] || null;
const findUserById = async (id) => (await q('SELECT id,name,email,free_credits,created_at FROM users WHERE id=$1', [id])).rows[0] || null;
async function createUser(name, email, passHash) {
  try { return (await q('INSERT INTO users(name,email,pass_hash) VALUES($1,$2,$3) RETURNING id,name,email,free_credits,created_at', [name, email, passHash])).rows[0]; }
  catch (e) { if (e.code === '23505') return null; throw e; }
}
async function upsertUser(name, email, passHash) {
  return (await q(`INSERT INTO users(name,email,pass_hash) VALUES($1,$2,$3)
    ON CONFLICT (email) DO UPDATE SET pass_hash=EXCLUDED.pass_hash RETURNING id,name,email,free_credits,created_at`, [name, email, passHash])).rows[0];
}
async function addReading({ userId, reference, kind, answers, title, amount = 0, currency = null }) {
  await q(`INSERT INTO readings(user_id,reference,kind,answers,title,amount_minor,currency) VALUES($1,$2,$3,$4,$5,$6,$7)
           ON CONFLICT (reference) DO NOTHING`, [userId, reference, kind, JSON.stringify(answers), title, amount, currency]);
}
const userReadings = async (userId) => (await q('SELECT id,reference,kind,title,created_at FROM readings WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100', [userId])).rows;
const readingById = async (id, userId) => (await q('SELECT * FROM readings WHERE id=$1 AND user_id=$2', [id, userId])).rows[0] || null;

// Spend one free credit and record the reading atomically.
async function spendCredit(userId, reference, answers, title) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const u = await c.query('UPDATE users SET free_credits=free_credits-1 WHERE id=$1 AND free_credits>0 RETURNING free_credits', [userId]);
    if (!u.rowCount) { await c.query('ROLLBACK'); return null; }
    await c.query(`INSERT INTO readings(user_id,reference,kind,answers,title) VALUES($1,$2,'free',$3,$4)`, [userId, reference, JSON.stringify(answers), title]);
    await c.query(`INSERT INTO credit_log(user_id,delta,reason) VALUES($1,-1,'used for a reading')`, [userId]);
    await c.query('COMMIT');
    return u.rows[0].free_credits;
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
async function adjustCredits(userId, delta, reason) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const u = await c.query('UPDATE users SET free_credits=GREATEST(0,free_credits+$2) WHERE id=$1 RETURNING free_credits', [userId, delta]);
    if (!u.rowCount) { await c.query('ROLLBACK'); return null; }
    await c.query('INSERT INTO credit_log(user_id,delta,reason) VALUES($1,$2,$3)', [userId, delta, reason]);
    await c.query('COMMIT');
    return u.rows[0].free_credits;
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
async function listUsers(search) {
  const s = (search || '').trim();
  return (await q(`SELECT u.id,u.name,u.email,u.free_credits,u.created_at,
      COUNT(r.id) FILTER (WHERE r.kind='paid')::int AS paid,
      COUNT(r.id) FILTER (WHERE r.kind='free')::int AS free,
      COUNT(r.id) FILTER (WHERE r.kind='admin')::int AS admin_free,
      COALESCE(SUM(r.amount_minor) FILTER (WHERE r.kind='paid'),0)::int AS spent_minor
    FROM users u LEFT JOIN readings r ON r.user_id=u.id
    WHERE $1='' OR u.name ILIKE '%'||$1||'%' OR u.email ILIKE '%'||$1||'%'
    GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200`, [s])).rows;
}
async function stats() {
  const a = (await q(`SELECT COUNT(*)::int AS users FROM users`)).rows[0];
  const b = (await q(`SELECT COUNT(*) FILTER (WHERE kind='paid')::int AS paid, COUNT(*) FILTER (WHERE kind='free')::int AS free,
      COALESCE(SUM(amount_minor) FILTER (WHERE kind='paid' AND currency=$1),0)::int AS revenue, MAX(currency) AS cur FROM readings`, [process.env.PAYSTACK_CURRENCY || 'USD'])).rows[0];
  const c = (await q(`SELECT COALESCE(SUM(free_credits),0)::int AS credits FROM users`)).rows[0];
  return { users: a.users, paid: b.paid, free: b.free, revenue: b.revenue, credits: c.credits };
}
module.exports = { enabled, migrate, upsertUser, findUserByEmail, findUserById, createUser, addReading, userReadings, readingById, spendCredit, adjustCredits, listUsers, stats };
