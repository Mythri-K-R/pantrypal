const cron = require('node-cron');
const pool = require('../config/db');

const {
  markExpiredItems,
  insertNotifications
} = require('../services/notification.service');

cron.schedule('0 0 * * *', async () => {
  console.log('🕒 Running expiry check job...');

  try {
    // 1️⃣ Mark expired items
    const expiredItems = await markExpiredItems(pool);

    if (expiredItems.length > 0) {
      // 2️⃣ Prepare notifications
      const notifications = expiredItems.map(item => ({
        customer_phone: item.customer_phone,
        title: 'Item Expired',
        message: 'One of your purchased items has expired.',
        type: 'EXPIRED',
        related_item_id: item.customer_item_id
      }));

      // 3️⃣ Insert notifications
      await insertNotifications(pool, notifications);

      console.log(`⛔ Expired ${expiredItems.length} item(s)`);
    } else {
      console.log('✅ No items to expire');
    }
  } catch (err) {
    console.error('❌ Expiry job error:', err.message);
  }
});
