const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

async function run() {
  try {
    const migrationsDir = path.join(__dirname, '..', 'db', 'migrations');
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql'));
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      console.log('Running', file);
      await pool.query(sql);
    }
    console.log('Migrations applied');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed', err.message || err);
    process.exit(1);
  }
}

run();
