const pool = require('../config/db');

exports.addStock = async (req, res) => {
  const { product_id, expiry_date, quantity } = req.body;

  await pool.query(
    `INSERT INTO batches (product_id, expiry_date, quantity_available)
     VALUES ($1,$2,$3)`,
    [product_id, expiry_date, quantity]
  );

  res.json({ message: 'Stock added' });
};
