const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Move database to a non-mapped volume directory to prevent Windows I/O lock issues in Docker
const dbDir = process.env.NODE_ENV === 'docker' ? '/data' : __dirname;
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const dbPath = path.join(dbDir, 'database.sqlite');
const db = new Database(dbPath);

// Helper to match our previous async PG-style queries
const query = (text, params = []) => {
  return new Promise((resolve, reject) => {
    try {
      if (text.trim().toUpperCase().startsWith('SELECT')) {
        const stmt = db.prepare(text);
        const rows = stmt.all(...params);
        resolve({ rows });
      } else {
        const stmt = db.prepare(text);
        const info = stmt.run(...params);
        resolve({ rows: [], lastID: info.lastInsertRowid, changes: info.changes });
      }
    } catch (err) {
      reject(err);
    }
  });
};

// Initialize Database
const initDb = () => {
  const sqlFile = path.resolve(__dirname, 'init.sql');
  if (fs.existsSync(sqlFile)) {
    const sql = fs.readFileSync(sqlFile, 'utf8');
    db.exec(sql);
    console.log('✅ SQLite Database Initialized via better-sqlite3');
  }
};

initDb();

module.exports = {
  query,
  pool: db // Not really a pool, but matches previous exports
};
