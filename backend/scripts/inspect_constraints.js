const pool = require('../src/config/db');

async function run() {
  try {
    const sql = `
      SELECT conname, pg_get_constraintdef(c.oid) as def
      FROM pg_constraint c
      JOIN pg_class t ON c.conrelid = t.oid
      WHERE t.relname = 'sales';
    `;
    const r = await pool.query(sql);
    console.log('Constraints on sales:');
    console.log(r.rows);
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

run();
