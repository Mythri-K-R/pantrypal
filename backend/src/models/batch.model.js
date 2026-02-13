const pool = require('../config/db');

exports.createBatch = async ({ product_id, expiry_date, quantity, mfd_date, price }) => {
  const result = await pool.query(
    `INSERT INTO batches (product_id, expiry_date, quantity_available, mfd_date, price)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [product_id, expiry_date, quantity, mfd_date, price]
  );
  return result.rows[0];
};

exports.getBatchesByProduct = async (product_id) => {
  const result = await pool.query(
    `SELECT * FROM batches
     WHERE product_id = $1
     ORDER BY expiry_date ASC`,
    [product_id]
  );
  return result.rows;
};

exports.reduceStockFEFO = async (product_id, qty) => {
  const batches = await pool.query(
    `SELECT * FROM batches
     WHERE product_id = $1 AND quantity_available > 0
     ORDER BY expiry_date ASC`,
    [product_id]
  );

  let remaining = qty;

  for (const batch of batches.rows) {
    if (remaining <= 0) break;

    const deduct = Math.min(batch.quantity_available, remaining);

    await pool.query(
      `UPDATE batches
       SET quantity_available = quantity_available - $1
       WHERE batch_id = $2`,
      [deduct, batch.batch_id]
    );

    remaining -= deduct;
  }

  if (remaining > 0) {
    throw new Error('Insufficient stock');
  }

  // Clean empty batches
  await pool.query(
    `DELETE FROM batches WHERE quantity_available = 0`
  );
};
