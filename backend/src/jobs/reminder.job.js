const cron = require('node-cron');
const pool = require('../config/db');

const {
  getDueReminders,
  insertNotifications
} = require('../services/notification.service');

// Runs every minute
cron.schedule('* 6 * * *', async () => {
  try {
    // 1️⃣ Fetch due reminders
    const dueReminders = await getDueReminders(pool);

    if (dueReminders.length > 0) {
      // 2️⃣ Prepare notifications
      const notifications = dueReminders.map(item => ({
        customer_phone: item.customer_phone,
        title: 'Usage Reminder',
        message: 'Reminder to use your item today.',
        type: 'REMINDER',
        related_item_id: item.customer_item_id
      }));

      // 3️⃣ Insert notifications
      await insertNotifications(pool, notifications);

      // 4️⃣ Disable reminders (one-time)
      await pool.query(
        `UPDATE customer_items
         SET reminder_enabled = false
         WHERE customer_item_id = ANY($1::int[])`,
        [dueReminders.map(i => i.customer_item_id)]
      );

      console.log(`⏰ Triggered ${dueReminders.length} reminder(s)`);
    }
  } catch (err) {
    console.error('❌ Reminder job failed:', err.message);
  }
});
