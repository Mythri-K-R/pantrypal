const pool = require('../config/db');

exports.createSale = async (req, res) => {
  const { retailer_id, claim_code, items } = req.body;

  if (!retailer_id || !claim_code || !items?.length) {
    return res.status(400).json({ error: 'Invalid sale data' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const saleResult = await client.query(
      `INSERT INTO sales (retailer_id, claim_code)
       VALUES ($1, $2)
       RETURNING sale_id`,
      [retailer_id, claim_code]
    );

    const sale_id = saleResult.rows[0].sale_id;

    for (const item of items) {
      const { barcode, quantity } = item;

      const productRes = await client.query(
        `SELECT product_id FROM products WHERE barcode = $1`,
        [barcode]
      );

      if (!productRes.rowCount) {
        throw new Error(`Product not found: ${barcode}`);
      }

      const product_id = productRes.rows[0].product_id;
      let remainingQty = quantity;

      const batchesRes = await client.query(
        `SELECT * FROM batches
         WHERE product_id = $1 AND quantity_available > 0
         ORDER BY expiry_date ASC`,
        [product_id]
      );

      for (const batch of batchesRes.rows) {
        if (remainingQty <= 0) break;

        const deduct = Math.min(batch.quantity_available, remainingQty);

        await client.query(
          `UPDATE batches
           SET quantity_available = quantity_available - $1
           WHERE batch_id = $2`,
          [deduct, batch.batch_id]
        );

        await client.query(
          `INSERT INTO sale_items (sale_id, batch_id, quantity)
           VALUES ($1, $2, $3)`,
          [sale_id, batch.batch_id, deduct]
        );

        remainingQty -= deduct;
      }

      if (remainingQty > 0) {
        throw new Error(`Insufficient stock for barcode ${barcode}`);
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ message: 'Sale processed successfully', sale_id });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
};
