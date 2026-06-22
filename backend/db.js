const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const isPostgres = !!(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_URL_NON_POOLING);

let pgPool = null;
let sqliteDb = null;

if (isPostgres) {
  const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  pgPool = new Pool({
    connectionString,
    ssl: {
      rejectUnauthorized: false
    }
  });
  console.log('🔌 PostgreSQL database connection pool initialized');
} else {
  // Move database to a non-mapped volume directory to prevent Windows I/O lock issues in Docker
  const dbDir = process.env.NODE_ENV === 'docker' ? '/data' : __dirname;
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

  const dbPath = path.join(dbDir, 'database.sqlite');
  // Load dynamically to prevent Vercel from bundling better-sqlite3 in production
  const Database = require('better-sqlite' + '3');
  sqliteDb = new Database(dbPath);
  console.log('🔌 SQLite database initialized');
}

// Helper to match async PG-style queries
const query = (text, params = []) => {
  if (isPostgres) {
    return new Promise(async (resolve, reject) => {
      try {
        // Translate SQLite '?' placeholders to PostgreSQL '$1, $2, ...'
        let pgText = text;
        let paramIndex = 1;
        pgText = pgText.replace(/\?/g, () => `$${paramIndex++}`);
        
        // Handle lastID for INSERT queries in PostgreSQL
        const isInsert = pgText.trim().toUpperCase().startsWith('INSERT');
        if (isInsert && !pgText.toUpperCase().includes('RETURNING')) {
          pgText += ' RETURNING id';
        }

        const res = await pgPool.query(pgText, params);
        
        let lastID = null;
        if (isInsert && res.rows.length > 0) {
          lastID = res.rows[0].id || res.rows[0].lastid;
        }

        resolve({
          rows: res.rows,
          lastID,
          changes: res.rowCount
        });
      } catch (err) {
        reject(err);
      }
    });
  } else {
    return new Promise((resolve, reject) => {
      try {
        if (text.trim().toUpperCase().startsWith('SELECT')) {
          const stmt = sqliteDb.prepare(text);
          const rows = stmt.all(...params);
          resolve({ rows });
        } else {
          const stmt = sqliteDb.prepare(text);
          const info = stmt.run(...params);
          resolve({ rows: [], lastID: info.lastInsertRowid, changes: info.changes });
        }
      } catch (err) {
        reject(err);
      }
    });
  }
};

// Initialize Database
const initDb = async () => {
  if (isPostgres) {
    try {
      // Check if users table exists
      const tableCheck = await pgPool.query(
        "SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users')"
      );
      if (!tableCheck.rows[0].exists) {
        console.log('⏳ First run: Initializing PostgreSQL tables...');
        const sqlFile = path.resolve(__dirname, 'init_postgres.sql');
        if (fs.existsSync(sqlFile)) {
          const sql = fs.readFileSync(sqlFile, 'utf8');
          await pgPool.query(sql);
          console.log('✅ PostgreSQL Database Initialized successfully');
        }
      } else {
        console.log('✅ PostgreSQL Database already initialized');
      }
    } catch (err) {
      console.error('❌ Failed to initialize PostgreSQL database:', err.message);
    }
  } else {
    const sqlFile = path.resolve(__dirname, 'init.sql');
    if (fs.existsSync(sqlFile)) {
      const sql = fs.readFileSync(sqlFile, 'utf8');
      sqliteDb.exec(sql);
      console.log('✅ SQLite Database Initialized via better-sqlite3');
    }
  }
};

initDb();

module.exports = {
  query,
  pool: isPostgres ? pgPool : sqliteDb
};

