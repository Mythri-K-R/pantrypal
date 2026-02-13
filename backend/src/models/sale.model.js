const pool = require('../config/db');

/**
 * Create a new sale with auto-generated passcode
 */
exports.createSale = async ({ retailer_id, items }) => {
  if (!retailer_id || !items?.length) {
    throw new Error('retailer_id and items are required');
  }

  // Generate 6-digit passcode
  const passcode = Math.random().toString().substring(2, 8).padStart(6, '0');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create sale record with timestamp. Also populate legacy claim_code.
    const saleResult = await client.query(
      `INSERT INTO sales (retailer_id, passcode, claim_code, created_at)
       VALUES ($1, $2, $2, NOW())
       RETURNING sale_id, passcode, created_at`,
      [retailer_id, passcode]
    );

    const sale_id = saleResult.rows[0].sale_id;
    let totalPrice = 0;

    // Process each item
    for (const item of items) {
      const { barcode, quantity } = item;

      // Get product and price
      const productRes = await client.query(
        `SELECT product_id FROM products WHERE barcode = $1`,
        [barcode]
      );

      if (!productRes.rowCount) {
        throw new Error(`Product not found for barcode: ${barcode}`);
      }

      const product_id = productRes.rows[0].product_id;
      let remainingQty = quantity;

      // Get batches in FEFO order (First Expiry First Out)
      const batchesRes = await client.query(
        `SELECT batch_id, quantity_available, price, expiry_date 
         FROM batches
         WHERE product_id = $1 AND quantity_available > 0
         ORDER BY expiry_date ASC`,
        [product_id]
      );

      if (!batchesRes.rowCount) {
        throw new Error(`No stock for barcode: ${barcode}`);
      }

      // Fulfill quantity from batches FEFO
      for (const batch of batchesRes.rows) {
        if (remainingQty <= 0) break;

        const deduct = Math.min(batch.quantity_available, remainingQty);
        const itemPrice = batch.price || 0;
        const itemTotal = deduct * itemPrice;
        totalPrice += itemTotal;

        // Deduct from batch
        await client.query(
          `UPDATE batches
           SET quantity_available = quantity_available - $1
           WHERE batch_id = $2`,
          [deduct, batch.batch_id]
        );

        // Create sale_item record
        await client.query(
          `INSERT INTO sale_items (sale_id, batch_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4)`,
          [sale_id, batch.batch_id, deduct, itemPrice]
        );

        remainingQty -= deduct;
      }

      if (remainingQty > 0) {
        throw new Error(`Insufficient stock for barcode: ${barcode}`);
      }
    }

    // Update sale with total price
    await client.query(
      `UPDATE sales SET total_price = $1 WHERE sale_id = $2`,
      [totalPrice, sale_id]
    );

    // Clean empty batches
    await client.query(`DELETE FROM batches WHERE quantity_available = 0`);

    await client.query('COMMIT');

    return {
      sale_id,
      passcode,
      total_price: totalPrice,
      created_at: saleResult.rows[0].created_at
    };

  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Get all sales for a retailer
 */
exports.getSalesByRetailer = async (retailer_id) => {
  const result = await pool.query(
    `SELECT sale_id, passcode, total_price, created_at
     FROM sales
     WHERE retailer_id = $1
     ORDER BY created_at DESC`,
    [retailer_id]
  );
  return result.rows;
};

/**
 * Get sale details with all items
 */
exports.getSaleById = async (sale_id) => {
  const saleRes = await pool.query(
    `SELECT sale_id, passcode, total_price, created_at, retailer_id
     FROM sales WHERE sale_id = $1`,
    [sale_id]
  );

  if (!saleRes.rowCount) {
    throw new Error('Sale not found');
  }

  const sale = saleRes.rows[0];

  // Get all items in this sale
  const itemsRes = await pool.query(
    `SELECT si.quantity, si.unit_price, p.product_id, p.product_name, p.barcode,
            b.batch_id, b.expiry_date, b.mfd_date
     FROM sale_items si
     JOIN batches b ON si.batch_id = b.batch_id
     JOIN products p ON b.product_id = p.product_id
     WHERE si.sale_id = $1`,
    [sale_id]
  );

  return {
    ...sale,
    items: itemsRes.rows
  };
};

/**
 * Get sale by passcode (customer claiming purchase)
 */
exports.getSaleByPasscode = async (passcode) => {
  const saleRes = await pool.query(
    `SELECT sale_id, passcode, total_price, created_at, retailer_id
     FROM sales WHERE passcode = $1`,
    [passcode]
  );

  if (!saleRes.rowCount) {
    throw new Error('Invalid passcode');
  }

  const sale = saleRes.rows[0];

  // Get retailer store name
  const retailerRes = await pool.query(
    `SELECT user_id, phone FROM users WHERE user_id = $1`,
    [sale.retailer_id]
  );

  // Get all items with product details
  const itemsRes = await pool.query(
    `SELECT si.quantity, si.unit_price, p.product_id, p.product_name, p.barcode, p.brand,
            b.batch_id, b.expiry_date, b.mfd_date, b.price
     FROM sale_items si
     JOIN batches b ON si.batch_id = b.batch_id
     JOIN products p ON b.product_id = p.product_id
     WHERE si.sale_id = $1`,
    [sale.sale_id]
  );

  return {
    sale_id: sale.sale_id,
    claim_code: sale.passcode,
    store_phone: retailerRes.rows[0]?.phone || 'N/A',
    purchase_date: sale.created_at,
    total_price: sale.total_price,
    items: itemsRes.rows
  };
};
