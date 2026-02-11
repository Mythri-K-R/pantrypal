/**
 * Mark expired items
 */
const markExpiredItems = async (pool) => {
  const result = await pool.query(
    `UPDATE customer_items
     SET status = 'EXPIRED'
     WHERE expiry_date < CURRENT_DATE
       AND status = 'ACTIVE'`
  );

  return result.rowCount;
};

/**
 * Fetch near-expiry items (next N days)
 */
const getNearExpiryItems = async (pool, days = 2) => {
  const result = await pool.query(
    `SELECT customer_item_id, customer_phone
     FROM customer_items
     WHERE expiry_date BETWEEN CURRENT_DATE
       AND CURRENT_DATE + ($1 * INTERVAL '1 day')
       AND status = 'ACTIVE'`,
    [days]
  );

  return result.rows;
};

/**
 * Insert notifications
 */
const insertNotifications = async (pool, notifications) => {
  for (const n of notifications) {
    await pool.query(
      `INSERT INTO notifications
       (customer_phone, title, message, type, related_item_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        n.customer_phone,
        n.title,
        n.message,
        n.type,
        n.related_item_id
      ]
    );
  }
};

/**
 * Fetch due reminders
 */
const getDueReminders = async (pool) => {
  const result = await pool.query(
    `SELECT customer_item_id, customer_phone
     FROM customer_items
     WHERE reminder_enabled = true
       AND reminder_at <= NOW()
       AND status = 'ACTIVE'`
  );

  return result.rows;
};


module.exports = {
  markExpiredItems,
  getNearExpiryItems,
  insertNotifications,
  getDueReminders
};
