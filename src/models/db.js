import { Pool } from 'pg';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, '..', 'setup.sql');
const authSchemaPath = path.join(__dirname, '..', 'week05-auth-setup.sql');

const connectionString = process.env.DATABASE_URL || process.env.DB_URL;
const nodeEnvironment = (process.env.NODE_ENV || 'production').toLowerCase();
const databaseHost = connectionString ? new URL(connectionString).hostname : '';
const useSsl = nodeEnvironment === 'production' || databaseHost.endsWith('.render.com');

const pool = new Pool({
  connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

let db = pool;

if (process.env.NODE_ENV === 'development' && process.env.ENABLE_SQL_LOGGING === 'true') {
  db = {
    async query(text, params) {
      try {
        const start = Date.now();
        const result = await pool.query(text, params);
        const duration = Date.now() - start;
        console.log('Executed query:', {
          text: text.replace(/\s+/g, ' ').trim(),
          duration: `${duration}ms`,
          rows: result.rowCount,
        });
        return result;
      } catch (error) {
        console.error('Error in query:', {
          text: text.replace(/\s+/g, ' ').trim(),
          error: error.message,
        });
        throw error;
      }
    },

    async close() {
      await pool.end();
    },
  };
}

const testConnection = async () => {
  try {
    if (!connectionString) {
      throw new Error('Database URL is missing. Set DATABASE_URL or DB_URL in the service environment.');
    }

    const result = await db.query('SELECT NOW() as current_time');
    console.log('Database connection successful:', result.rows[0].current_time);
    return true;
  } catch (error) {
    console.error('Database connection failed:', error.message);
    throw error;
  }
};

const requiredTables = [
  'organization',
  'service_project',
  'category',
  'project_category',
  'roles',
  'users',
  'web_sessions',
  'project_volunteer',
];

const findMissingTables = async () => {
  const result = await db.query(
    `SELECT tablename
     FROM pg_tables
     WHERE schemaname = 'public' AND tablename = ANY($1::text[]);`,
    [requiredTables],
  );
  const existing = new Set(result.rows.map((row) => row.tablename));
  return requiredTables.filter((table) => !existing.has(table));
};

const initializeDatabase = async () => {
  const missingTables = await findMissingTables();
  const authSchemaSql = await readFile(authSchemaPath, 'utf8');

  if (missingTables.length > 0) {
    console.log(`Initializing database schema (missing: ${missingTables.join(', ')}).`);
    const schemaSql = await readFile(schemaPath, 'utf8');
    await db.query(schemaSql);
  }

  await db.query(authSchemaSql);
  console.log('Database is ready. Admin account ensured.');
};

export { db as default, testConnection, initializeDatabase };
