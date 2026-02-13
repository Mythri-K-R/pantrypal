const pool = require('../src/config/db');

async function run() {
  try {
    const r = await pool.query('SELECT * FROM retailers LIMIT 20');
    console.log('Retailers sample:', r.rows);
    process.exit(0);
  } catch (e) {
    console.error('Inspect retailers failed', e.message || e);
    process.exit(1);
  }
}

run();
