const cron = require('node-cron');
const pool = require('../config/db');

const {
  getNearExpiryItems,
  insertNotifications
} = require('../services/notification.service');

cron.schedule('0 * * * *', async () => {
  console.log('⚠️ Running near-expiry check job...');

  try {
    // 1️⃣ Fetch near-expiry ACTIVE items
    const nearExpiryItems = await getNearExpiryItems(pool, 2);

    if (nearExpiryItems.length > 0) {
      // 2️⃣ Update their status
      await pool.query(
        `UPDATE customer_items
         SET status = 'NEAR_EXPIRY'
         WHERE customer_item_id = ANY($1::int[])`,
        [nearExpiryItems.map(i => i.customer_item_id)]
      );

      // 3️⃣ Prepare notifications
      const notifications = nearExpiryItems.map(item => ({
        customer_phone: item.customer_phone,
        title: 'Item Near Expiry',
        message: 'Use this item soon to avoid wastage.',
        type: 'NEAR_EXPIRY',
        related_item_id: item.customer_item_id
      }));

      // 4️⃣ Insert notifications
      await insertNotifications(pool, notifications);

      console.log(`⚠️ Marked ${nearExpiryItems.length} item(s) as NEAR_EXPIRY`);
    } else {
      console.log('✅ No near-expiry items');
    }
  } catch (err) {
    console.error('❌ Near-expiry job failed:', err.message);
  }
});
