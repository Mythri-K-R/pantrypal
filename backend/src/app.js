const express = require('express');
const cors = require('cors');

/* 🔄 START BACKGROUND JOBS */
require('./jobs/expiry.job');
require('./jobs/nearExpiry.job')
require('./jobs/reminder.job');
const app = express();

/* ✅ MIDDLEWARES FIRST */
app.use(cors());
app.use(express.json());

/* Routes */
const authRoutes = require('./auth/auth.routes');
const customerRoutes = require('./routes/customer.routes');
const productRoutes = require('./routes/product.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const salesRoutes = require('./routes/sales.routes');
const retailerRoutes = require('./routes/retailer.routes'); // ✅ ADD THIS
const internalRoutes = require('./routes/internal.routes');

app.use('/api/auth', authRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/retailer', retailerRoutes); // ✅ ADD THIS
app.use('/api/internal', internalRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'PantryPal Backend Running 🚀' });
});

module.exports = app;
