import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

// All credentials are read from .env — never hardcoded.
// Required .env keys:
//   DB_SERVER       e.g. IT-TECH  or  IT-TECH\SQLEXPRESS
//   DB_DATABASE     e.g. HandyWorxDB
//   DB_USER         SQL login name
//   DB_PASSWORD     SQL login password
// Optional:
//   DB_PORT         defaults to 1433 (SQL Server standard)
//   DB_INSTANCE     named instance, e.g. SQLEXPRESS

const requiredVars = ['DB_SERVER', 'DB_DATABASE', 'DB_USER', 'DB_PASSWORD'];
const missing = requiredVars.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`[db] Missing required .env variables: ${missing.join(', ')}`);
  console.error('[db] Server will start but all database operations will fail.');
}

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 1433,
  options: {
    encrypt: true,
    trustServerCertificate: process.env.DB_TRUST_CERTIFICATE === 'false',
    enableArithAbort: true,
    instanceName: process.env.DB_INSTANCE || undefined,
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

let pool = null;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getPool() {
  if (pool) return pool;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[db] Connecting to SQL Server (attempt ${attempt}/${MAX_RETRIES})...`);
      pool = await sql.connect(config);
      console.log('[db] Connected to SQL Server successfully.');
      return pool;
    } catch (err) {
      pool = null;
      const isLast = attempt === MAX_RETRIES;
      console.error(`[db] Connection attempt ${attempt} failed: ${err.message}`);
      if (!isLast) {
        console.log(`[db] Retrying in ${RETRY_DELAY_MS / 1000}s...`);
        await sleep(RETRY_DELAY_MS);
      } else {
        console.error('[db] All connection attempts exhausted.');
        throw err;
      }
    }
  }
}

export async function query(q, params = {}) {
  const p = await getPool();
  const req = p.request();
  Object.entries(params).forEach(([key, val]) => req.input(key, val));
  return req.query(q);
}

export async function execute(procName, params = {}) {
  const p = await getPool();
  const req = p.request();
  Object.entries(params).forEach(([key, val]) => req.input(key, val));
  return req.execute(procName);
}

export { sql };
