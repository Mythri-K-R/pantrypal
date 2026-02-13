const pool = require('../config/db');

exports.dbSchemaCheck = async (req, res) => {
  try {
    const required = {
      sales: ['sale_id','retailer_id','passcode','total_price','created_at'],
      sale_items: ['sale_item_id','sale_id','batch_id','quantity','unit_price'],
      customer_items: ['customer_item_id','customer_id','sale_id','product_id','expiry_date','status'],
      batches: ['batch_id','product_id','expiry_date','quantity_available','mfd_date','price'],
      products: ['product_id','barcode','product_name'],
      users: ['user_id','phone','role']
    };

    const results = {};

    for (const [table, cols] of Object.entries(required)) {
      const q = `SELECT column_name FROM information_schema.columns WHERE table_name = $1`;
      const r = await pool.query(q, [table]);
      const existing = r.rows.map(r => r.column_name);
      results[table] = cols.map(c => ({ column: c, exists: existing.includes(c) }));
    }

    res.json({ ok: true, results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
};
