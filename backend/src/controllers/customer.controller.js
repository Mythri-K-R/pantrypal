const pool = require('../config/db');

/* =====================================================
   🧾 CLAIM PURCHASE USING CLAIM CODE
===================================================== */
const claimPurchase = async (req, res) => {
  const { claim_code } = req.body;
  const customerPhone = req.user.phone;

  if (!claim_code) {
    return res.status(400).json({ error: 'Claim code required' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1️⃣ Find unclaimed sale
    const saleRes = await client.query(
      `SELECT sale_id
       FROM sales
       WHERE claim_code = $1
         AND processed = false`,
      [claim_code]
    );

    if (!saleRes.rowCount) {
      throw new Error('Invalid or already claimed code');
    }

    const sale_id = saleRes.rows[0].sale_id;

    // 2️⃣ Get sold items
    const itemsRes = await client.query(
      `SELECT 
         si.quantity,
         b.product_id,
         b.expiry_date
       FROM sale_items si
       JOIN batches b ON si.batch_id = b.batch_id
       WHERE si.sale_id = $1`,
      [sale_id]
    );

    // 3️⃣ Insert into customer_items
    for (const item of itemsRes.rows) {
      for (let i = 0; i < item.quantity; i++) {
        await client.query(
          `INSERT INTO customer_items
           (customer_phone, product_id, sale_id, expiry_date, status, purchase_date)
           VALUES ($1, $2, $3, $4, 'ACTIVE', CURRENT_DATE)`,
          [
            customerPhone,
            item.product_id,
            sale_id,
            item.expiry_date
          ]
        );
      }
    }

    // 4️⃣ Mark sale as processed
    await client.query(
      `UPDATE sales
       SET customer_phone = $1,
           processed = true
       WHERE sale_id = $2`,
      [customerPhone, sale_id]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Purchase claimed successfully',
      sale_id
    });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
};


/* =====================================================
   📦 GET CUSTOMER ITEMS
===================================================== */
const getCustomerItems = async (req, res) => {
  try {
    const customerPhone = req.user.phone;

    const result = await pool.query(
      `SELECT 
         ci.customer_item_id,
         ci.product_id,
         p.product_name,
         ci.expiry_date,
         ci.status,
         ci.purchase_date
       FROM customer_items ci
       JOIN products p ON ci.product_id = p.product_id
       WHERE ci.customer_phone = $1
       ORDER BY ci.purchase_date DESC`,
      [customerPhone]
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


/* =====================================================
   ✅ MARK ITEM AS USED
===================================================== */
const markItemAsUsed = async (req, res) => {
  try {
    const customerPhone = req.user.phone;
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE customer_items
       SET status = 'USED',
           used_at = NOW()
       WHERE customer_item_id = $1
         AND customer_phone = $2
         AND status = 'ACTIVE'
       RETURNING *`,
      [id, customerPhone]
    );

    if (!result.rowCount) {
      return res.status(400).json({
        error: 'Item not found or already used'
      });
    }

    res.json({
      message: 'Item marked as USED',
      item: result.rows[0]
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


/* =====================================================
   🔔 GET CUSTOMER ALERTS (EXPIRED + NEAR EXPIRY)
===================================================== */
const getCustomerAlerts = async (req, res) => {
  try {
    const customerPhone = req.user.phone;

    const result = await pool.query(
      `SELECT 
         customer_item_id,
         product_id,
         expiry_date,
         status
       FROM customer_items
       WHERE customer_phone = $1
         AND status IN ('EXPIRED', 'NEAR_EXPIRY')
       ORDER BY expiry_date ASC`,
      [customerPhone]
    );

    res.json({
      count: result.rowCount,
      alerts: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* =====================================================
   ⏰ SET REMINDER FOR AN ITEM
===================================================== */
const setItemReminder = async (req, res) => {
  try {
    const customerPhone = req.user.phone;
    const { id } = req.params;
    const { date, time } = req.body;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Reminder date is required'
      });
    }

    // Default time = 06:00 if not provided
    const reminderTime = time || '06:00';
    const reminderAt = `${date} ${reminderTime}`;

    const result = await pool.query(
      `UPDATE customer_items
       SET reminder_at = $1,
           reminder_enabled = true
       WHERE customer_item_id = $2
         AND customer_phone = $3
         AND status = 'ACTIVE'
       RETURNING customer_item_id, reminder_at`,
      [reminderAt, id, customerPhone]
    );

    if (!result.rowCount) {
      return res.status(400).json({
        success: false,
        message: 'Item not found or not ACTIVE'
      });
    }

    res.json({
      success: true,
      message: 'Reminder set successfully',
      data: result.rows[0]
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

/* =====================================================
   📦 EXPORTS
===================================================== */
module.exports = {
  claimPurchase,
  getCustomerItems,
  markItemAsUsed,
  getCustomerAlerts,
  setItemReminder
};
