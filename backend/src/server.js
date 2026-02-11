require('dotenv').config();
require('./config/db'); // DB connect

require('./jobs/expiry.job'); // 🔥 ADD THIS

const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ PantryPal backend running on port ${PORT}`);
});
