const pool = require('../config/db');

exports.findByBarcode = async (barcode) => {
  const result = await pool.query(
    'SELECT * FROM products WHERE barcode = $1',
    [barcode]
  );
  return result.rows[0];
};

exports.createProduct = async ({ barcode, product_name, brand, category, unit }) => {
  const result = await pool.query(
    `INSERT INTO products (barcode, product_name, brand, category, unit)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [barcode, product_name, brand, category, unit]
  );
  return result.rows[0];
};
